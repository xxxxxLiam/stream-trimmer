/**
 * File: captionSplit.ts
 * Path: src/renderer/src/shared/utils/captionSplit.ts
 * Description: Splits timed words into Final Cut caption chunks, Liam's own way (plans/
 *   transcript-captions-plan.md): a caption never passes the character limit except a single word
 *   longer than it, which stands alone; stops at the word limit, except up to two extra words may
 *   join when the caption still fits; breaks early at a sentence end or comma, or at a pause of
 *   0.35s or more.
 *   Natural phrasing (Liam, 5 Dec): a caption never ENDS on a joining word (and, but, to, the, of...),
 *   which starts the next caption instead; two capitalised words in a run (a name) stay together; and
 *   a caption carries no punctuation at all (punctuation still decides where a caption breaks).
 *   Captions sit back to back; a pause over 1s ends a caption 0.2s after its last word instead of
 *   stretching it to the next one. Pure: no storage, no React, no Final Cut.
 */

export interface CaptionWord {
  start: number;
  end: number;
  text: string;
}

export interface SplitCaptionsOptions {
  maxChars?: number;
  maxWords?: number;
}

export interface Caption {
  start: number;
  end: number;
  text: string;
  /** Who is speaking, when the clip's speakers are known: the interviewer's captions are orange, the guest's white. */
  speaker?: "interviewer" | "guest";
}

const SENTENCE_END = /[.?!,;:]$/;

/**
 * Words a caption must not end on: the break goes BEFORE them, so they start the next caption. Read off
 * Liam's finished Zuhd Ship edit (5 Dec): every "and" starts a caption ("being poor" | "and broke" | "and not
 * having"), while articles and prepositions do end them ("this is the" | "misunderstanding", "means to get to"),
 * so only the joining conjunctions are here.
 */
const JOINING_WORDS = new Set("and or but nor so yet because if although though unless while whereas".split(" "));

/** The word as spoken, for rule lookups: no punctuation, lower case. */
function bare(word: string): string {
  return word.toLowerCase().replace(/[^\p{L}\p{N}'’]/gu, "");
}

function isJoining(word: string): boolean {
  return JOINING_WORDS.has(bare(word).replace(/’/g, "'"));
}

/** A capitalised word that is not "I": half of a name when two sit side by side. */
function isCapitalised(word: string): boolean {
  const w = word.replace(/^[^\p{L}]+/u, "");
  return /^\p{Lu}/u.test(w) && bare(w) !== "i" && !/^\p{Lu}{1}'/u.test(w);
}

/** Whether a caption break between `prev` and `next` would split a name or leave `prev` hanging on a joining word. */
function badBreak(prev: string, next: string): boolean {
  if (SENTENCE_END.test(prev)) return false;
  return isJoining(prev) || (isCapitalised(prev) && isCapitalised(next));
}

/** A caption's text: no punctuation but a question mark (his finished edit shows "means?" and "any money?"), capitals kept. Apostrophes and hyphens inside a word stay (don't, well-known). */
export function plainCaptionText(text: string): string {
  return text
    .replace(/[^\p{L}\p{N}\s'’\-%$?]/gu, "")
    .replace(/(^|\s)['’\-]+/g, "$1")
    .replace(/['’\-]+(?=\s|$)/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
const PAUSE_BREAK_SECONDS = 0.35;
const LONG_PAUSE_SECONDS = 1;
const TRAILING_GAP_SECONDS = 0.2;

function groupText(words: readonly string[]): string {
  return plainCaptionText(words.join(" "));
}

/**
 * Whether `word` may join `current` under the character and word-count limits (timing-agnostic).
 * Never more than maxWords+2 words; the (maxWords+1)th and (maxWords+2)th only join when the
 * caption still fits the character limit — which is also what keeps every group within maxChars
 * in the first place.
 */
function fits(current: readonly string[], word: string, maxChars: number, maxWords: number): boolean {
  if (current.length >= maxWords + 2) return false;
  return groupText([...current, word]).length <= maxChars;
}


/**
 * Closes `current` before `next`. When the break was only forced by the limits (not by a sentence end or a
 * pause), any trailing words that should not end a caption (a joining word, half a name) move down to start
 * the next caption, as long as something is left behind. Returns the new current group.
 */
function breakBefore<T>(groups: T[][], current: T[], next: T, forced: boolean, textOf: (item: T) => string): T[] {
  const carried: T[] = [];
  if (!forced) {
    let after = next;
    while (current.length - carried.length > 1) {
      const last = current[current.length - 1 - carried.length];
      if (!badBreak(textOf(last), textOf(after))) break;
      carried.unshift(last);
      after = last;
    }
  }
  groups.push(carried.length ? current.slice(0, current.length - carried.length) : current);
  return [...carried, next];
}

/**
 * Splits already-timed words into captions. `words` must be in time order. The same rule as
 * {@link splitCaptionText}, plus the two rules only timing can give: breaking before a word that
 * follows a pause of 0.35s or more, and letting a long gap end a caption early instead of holding
 * it open until the next one starts.
 */
/** YouTube's speaker-change marker (">>", sometimes escaped as "&gt;&gt;"), never spoken. */
const SPEAKER_MARK = /^(?:>>|&gt;&gt;)+\s*/;

/** The words with YouTube's ">>" speaker-change markers taken off; a word that was only a marker is dropped. */
export function withoutSpeakerMarks(words: readonly CaptionWord[]): CaptionWord[] {
  return words.map((w) => ({ ...w, text: w.text.replace(SPEAKER_MARK, "").trim() })).filter((w) => w.text.length > 0);
}

export function splitCaptions(rawWords: readonly CaptionWord[], opts: SplitCaptionsOptions = {}): Caption[] {
  const words = withoutSpeakerMarks(rawWords);
  const maxChars = opts.maxChars ?? 16;
  const maxWords = opts.maxWords ?? 3;
  const groups: CaptionWord[][] = [];
  let current: CaptionWord[] = [];

  for (const w of words) {
    if (current.length === 0) {
      current = [w];
      continue;
    }
    const prev = current[current.length - 1];
    const pause = w.start - prev.end;
    const mustBreak = SENTENCE_END.test(prev.text) || pause >= PAUSE_BREAK_SECONDS;
    const canJoin = fits(
      current.map((c) => c.text),
      w.text,
      maxChars,
      maxWords,
    );
    if (canJoin && !mustBreak) {
      current.push(w);
    } else {
      current = breakBefore(groups, current, w, mustBreak, (c) => c.text);
    }
  }
  if (current.length) groups.push(current);

  return groups.map((g, i) => {
    const start = g[0].start;
    const lastEnd = g[g.length - 1].end;
    const next = groups[i + 1];
    const gapToNext = next ? next[0].start - lastEnd : Infinity;
    const end = gapToNext > LONG_PAUSE_SECONDS ? lastEnd + TRAILING_GAP_SECONDS : next ? next[0].start : lastEnd + TRAILING_GAP_SECONDS;
    return { start, end, text: groupText(g.map((w) => w.text)) };
  });
}

/**
 * The same character- and word-count rule as {@link splitCaptions}, over plain text with no word
 * timings (a hand-made caption line): no pause can be read, so only a sentence end or comma forces
 * an early break. Used for a style preview and anywhere there is text but no per-word times.
 */
export function splitCaptionText(text: string, opts: SplitCaptionsOptions = {}): string[] {
  const maxChars = opts.maxChars ?? 16;
  const maxWords = opts.maxWords ?? 3;
  const words = text.trim().split(/\s+/).filter(Boolean);
  const groups: string[][] = [];
  let current: string[] = [];

  for (const w of words) {
    if (current.length === 0) {
      current = [w];
      continue;
    }
    const prev = current[current.length - 1];
    const mustBreak = SENTENCE_END.test(prev);
    const canJoin = fits(current, w, maxChars, maxWords);
    if (canJoin && !mustBreak) {
      current.push(w);
    } else {
      current = breakBefore(groups, current, w, mustBreak, (c) => c);
    }
  }
  if (current.length) groups.push(current);

  return groups.map(groupText);
}
