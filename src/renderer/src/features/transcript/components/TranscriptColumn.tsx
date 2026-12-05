/**
 * File: TranscriptColumn.tsx
 * Path: src/renderer/src/features/transcript/components/TranscriptColumn.tsx
 * Description: Left column (FIND). Windowed transcript: the whole transcript is searchable in
 *   memory, only ~40 lines are drawn. Click a line to seek, drag across lines to set a range
 *   snapped to whole caption lines, used ranges render hatched with a "used" tag.
 */
import TranscriptWait from "./TranscriptWait";
import { usePanelHost } from "../../../modules/layout/hooks/PanelHostContext";
import { useYouTubeConnection } from "../../../shared/utils/youtubeConnection";
import { transcriptSignInHelps } from "../../../shared/utils/transcriptOutcome";
import { PILL_HIT, PRIMARY_PILL, QUIET_PILL } from "../../../shared/utils/pillClasses";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { useCampaign } from "../../campaigns/hooks/CampaignContext";
import { useClipperContext } from "../../../modules/clipper/hooks/ClipperContext";
import { formatTimestamp, parseTimestamp, type TranscriptLine } from "../../../shared/utils/clip";
import { formatClock } from "../../../shared/utils/clock";
import { useSegmentsState } from "../../../shared/hooks/useSegmentsState";
import {
  WINDOW_SIZE,
  isLineUsed,
  lineOverlaps,
  snapRangeByIndex,
  snapRangeToWords,
  foldForSearch,
  isClickDrag,
  type LinePoint,
  type TimeRange,
} from "../utils/transcript";
import { useTranscriptWindowState } from "../hooks/useTranscriptWindowState";

import { IconChevronDown, IconChevronUp, IconSearch } from "../../../shared/components/PanelIcons";
import TranscriptCopyMenu from "./TranscriptCopyMenu";
export type TranscriptColumnProps = {
  className?: string;
  /** Playhead seconds. Defaults to the last seek the transcript asked for. */
  playhead?: number;
  /** Already-published ranges for this video. Defaults to the active campaign's. */
  usedRanges?: readonly TimeRange[];
  /** Seek the player. Defaults to the clipper's requestSeek. */
  onSeek?: (seconds: number) => void;
  /** Set the in/out range (seconds, already snapped to line edges). Defaults to the clipper's in/out. */
  onRangeChange?: (start: number, end: number) => void;
};

const NO_RANGES: readonly TimeRange[] = [];

/** How far along a row's text the pointer is (0 to 1): by the character under it, else by width. */
function textFraction(e: PointerEvent<HTMLElement>): number {
  const el = e.currentTarget.querySelector<HTMLElement>("[data-text]");
  if (!el) return 0;
  const len = (el.textContent ?? "").length;
  const at = (document as Document & { caretRangeFromPoint?: (x: number, y: number) => Range | null }).caretRangeFromPoint?.(e.clientX, e.clientY);
  if (at && len > 0 && el.contains(at.startContainer)) {
    // Characters before the caret inside the span (marks split the text into several nodes).
    const before = document.createRange();
    before.selectNodeContents(el);
    before.setEnd(at.startContainer, at.startOffset);
    return Math.min(1, Math.max(0, before.toString().length / len));
  }
  const box = el.getBoundingClientRect();
  return box.width > 0 ? Math.min(1, Math.max(0, (e.clientX - box.left) / box.width)) : 0;
}

const fmt = (n: number) => n.toLocaleString("en-US");

/** Wrap occurrences of `q` inside one line in <mark>. Cross-line hits are marked by the row ring. */
function highlight(text: string, q: string): ReactNode {
  const needle = foldForSearch(q.trim());
  if (!needle) return text;
  const lower = foldForSearch(text);
  if (lower.length !== text.length) return text; // case-mapping changed length; skip rather than misplace
  const out: ReactNode[] = [];
  let at = 0;
  for (;;) {
    const hit = lower.indexOf(needle, at);
    if (hit < 0) break;
    if (hit > at) out.push(text.slice(at, hit));
    out.push(
      <mark key={hit} className="rounded-chip bg-ice-tint-30 text-fg">
        {text.slice(hit, hit + needle.length)}
      </mark>,
    );
    at = hit + needle.length;
  }
  if (out.length === 0) return text;
  if (at < text.length) out.push(text.slice(at));
  return out;
}

/**
 * The match the search is on, or null. `active` is reset in an effect, so for one render
 * after the result set shrinks (typing one more character, clearing the box, Escape) it can
 * point past the end of `matches`. Reading `.line` off that undefined threw, and with no
 * error boundary React unmounted the whole app (B-1).
 */
export function pickActiveMatch<T>(matches: readonly T[], active: number): T | null {
  return active >= 0 && active < matches.length ? matches[active] : null;
}

/**
 * Pause cuts, captions and punch-in zooms all need per-word times (fcpxml.ts, autoEditPayload.ts);
 * a video whose only captions are hand-made/uploaded (no inline per-word tags) never has them, so
 * auto-edit silently cuts nothing for it no matter which settings are on. True only once a
 * transcript has actually loaded (an empty/unloaded one says nothing about word timing).
 */
export function missingWordTiming(
  hasTranscript: boolean,
  lines: readonly TranscriptLine[] | null,
  campaign: { pauseSetting?: unknown; captionsOn?: boolean; zoomsOn?: boolean } | null,
): boolean {
  const wantsWordTiming = !!campaign && (!!campaign.pauseSetting || campaign.captionsOn === true || campaign.zoomsOn === true);
  return hasTranscript && wantsWordTiming && !(lines ?? []).some((l) => l.words && l.words.length > 0);
}

function isInMarkedRange(line: Parameters<typeof lineOverlaps>[0], ranges: readonly TimeRange[]): boolean {
  return ranges.some((r) => lineOverlaps(line, r));
}

export default function TranscriptColumn({
  className,
  playhead,
  usedRanges,
  onSeek,
  onRangeChange,
}: TranscriptColumnProps) {
  const clipper = useClipperContext();
  const { active: campaign } = useCampaign();
  const { info, videoId, transcript, transcriptError, transcriptKind, retryTranscript, loadingTranscript, ensureTranscript, seekRequest } = clipper;
  const { openSignIn } = usePanelHost();
  const connected = useYouTubeConnection().connected;
  const signInHelps = transcriptSignInHelps(transcriptKind);
  // A sign-in that lands while this prompt is showing tries the transcript again by itself.
  const wasConnected = useRef(connected);
  useEffect(() => {
    if (signInHelps && connected && !wasConnected.current) retryTranscript();
    wasConnected.current = connected;
  }, [signInHelps, connected, retryTranscript]);

  // Load lazily the first time a video is present.
  useEffect(() => {
    if (info) ensureTranscript();
  }, [info, ensureTranscript]);

  const head = playhead ?? seekRequest?.time ?? 0;
  const seek = onSeek ?? clipper.requestSeek;
  const setRange = useMemo(
    () =>
      onRangeChange ??
      ((s: number, e: number) => {
        // Floor the in, ceil the out: whole-second text must still cover the whole caption lines.
        clipper.setStartText(formatTimestamp(Math.floor(s)));
        clipper.setEndText(formatTimestamp(Math.ceil(e)));
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [onRangeChange, clipper.setStartText, clipper.setEndText],
  );
  const campaignRanges = videoId ? campaign?.usedRanges[videoId] : undefined;
  const used: readonly TimeRange[] = usedRanges ?? campaignRanges ?? NO_RANGES;

  const { segments: markedSegments } = useSegmentsState();
  const inSec = parseTimestamp(clipper.startText);
  const outSec = parseTimestamp(clipper.endText);
  const marked = useMemo<readonly TimeRange[]>(() => {
    const out: TimeRange[] = markedSegments.map((s) => ({ start: s.start, end: s.end }));
    if (inSec != null && outSec != null && outSec > inSec) out.push({ start: inSec, end: outSec });
    return out;
  }, [markedSegments, inSec, outSec]);

  const w = useTranscriptWindowState({ lines: transcript, playhead: head });

  // ---- scrolling -------------------------------------------------------------------------
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const rowEl = (line: number) =>
    scrollRef.current?.querySelector<HTMLElement>(`[data-line="${line}"]`) ?? null;

  // Keep the viewport still when lines are added above, or trimmed from the top.
  const anchor = useRef<{ line: number; delta: number } | null>(null);
  const withAnchor = useCallback((fn: () => void) => {
    const sc = scrollRef.current;
    if (sc) {
      const rows = sc.querySelectorAll<HTMLElement>("[data-line]");
      for (const el of rows) {
        if (el.offsetTop + el.offsetHeight > sc.scrollTop) {
          anchor.current = { line: Number(el.dataset.line), delta: el.offsetTop - sc.scrollTop };
          break;
        }
      }
    }
    fn();
  }, []);
  useLayoutEffect(() => {
    const a = anchor.current;
    anchor.current = null;
    const sc = scrollRef.current;
    if (!a || !sc) return;
    const el = sc.querySelector<HTMLElement>(`[data-line="${a.line}"]`);
    if (el) sc.scrollTop = el.offsetTop - a.delta;
  }, [w.win.from, w.win.to]);

  const loadEarlier = useCallback(() => withAnchor(w.loadEarlier), [withAnchor, w.loadEarlier]);
  const loadLater = useCallback(() => withAnchor(w.loadLater), [withAnchor, w.loadLater]);

  // Bottom sentinel draws the next lines when it scrolls into view.
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const loadLaterRef = useRef(loadLater);
  loadLaterRef.current = loadLater;
  useEffect(() => {
    const el = sentinelRef.current;
    const root = scrollRef.current;
    if (!el || !root || !w.hasLater || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) loadLaterRef.current();
      },
      { root, rootMargin: "0px 0px 80px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [w.hasLater, w.win.to]);

  // Jump to a search match: centre it.
  useEffect(() => {
    if (!w.focus) return;
    rowEl(w.focus.line)?.scrollIntoView({ block: "center" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w.focus?.nonce]);

  // Follow the playhead.
  const [follow, setFollow] = useState(true);
  useEffect(() => {
    if (!follow || w.playheadIndex < 0) return;
    rowEl(w.playheadIndex)?.scrollIntoView({ block: "nearest" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [follow, w.playheadIndex]);

  // Cmd/Ctrl+F is handled app-wide (routes/App.tsx): it opens this tab and focuses the search box.

  // ---- click to seek, drag to set a range -------------------------------------------------
  type Drag = { a: number; b: number; pa: LinePoint; pb: LinePoint };
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const lastAnchor = useRef<number | null>(null);
  const dragging = drag !== null;

  const finish = useCallback(
    (commit: boolean) => {
      const d = dragRef.current;
      dragRef.current = null;
      setDrag(null);
      if (!d || !commit) return;
      if (d.a === d.b && isClickDrag(d.pa, d.pb)) {
        const line = w.all[d.a];
        if (line) {
          lastAnchor.current = d.a;
          setFollow(true);
          seek(line.start);
        }
        return;
      }
      // The ends snap to words, not to whole caption lines.
      const r = snapRangeToWords(w.all, d.pa, d.pb) ?? snapRangeByIndex(w.all, d.a, d.b);
      if (r) {
        lastAnchor.current = Math.min(d.a, d.b);
        setRange(r.start, r.end);
      }
    },
    [w.all, seek, setRange],
  );

  useEffect(() => {
    if (!dragging) return;
    const up = () => finish(true);
    const cancel = () => finish(false);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    return () => {
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
    };
  }, [dragging, finish]);

  const onRowPointerDown = (e: PointerEvent<HTMLButtonElement>, i: number) => {
    if (e.button !== 0) return;
    // Touch pointers are implicitly captured to the first element; release so enter fires on rows.
    (e.currentTarget as Element).releasePointerCapture?.(e.pointerId);
    const a = e.shiftKey && lastAnchor.current != null ? lastAnchor.current : i;
    const p = { line: i, frac: textFraction(e) };
    const pa = a === i ? p : { line: a, frac: 0 };
    dragRef.current = { a, b: i, pa, pb: p };
    setDrag(dragRef.current);
  };
  const onRowPointerMove = (e: PointerEvent<HTMLButtonElement>, i: number) => {
    const d = dragRef.current;
    if (!d) return;
    const pb = { line: i, frac: textFraction(e) };
    if (d.b === i && Math.abs(pb.frac - d.pb.frac) < 0.001) return;
    dragRef.current = { ...d, b: i, pb };
    setDrag(dragRef.current);
  };
  // Keyboard: Enter/Space seeks; Shift+Enter/Space extends a range from the last line chosen.
  const onRowClick = (e: MouseEvent<HTMLButtonElement>, i: number) => {
    if (e.detail !== 0) return; // pointer clicks are handled by the drag path
    const line = w.all[i];
    if (!line) return;
    if (e.shiftKey && lastAnchor.current != null) {
      const r = snapRangeByIndex(w.all, lastAnchor.current, i);
      if (r) setRange(r.start, r.end);
      return;
    }
    lastAnchor.current = i;
    setFollow(true);
    seek(line.start);
  };

  const onSearchKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (e.shiftKey) w.prevMatch();
      else w.nextMatch();
    } else if (e.key === "Escape" && w.query) {
      e.preventDefault();
      w.setQuery("");
    }
  };

  // ---- derived view state ----------------------------------------------------------------
  const selected = drag ? snapRangeByIndex(w.all, drag.a, drag.b) : null;
  const activeMatch = pickActiveMatch(w.matches, w.active);
  const matchLines = useMemo(() => {
    const s = new Set<number>();
    for (const m of w.matches) if (m.line >= w.win.from && m.line < w.win.to) s.add(m.line);
    return s;
  }, [w.matches, w.win.from, w.win.to]);

  const hasTranscript = w.total > 0;
  const noWordTiming = missingWordTiming(hasTranscript, transcript, campaign);
  const noMatches = w.query.trim() !== "" && w.matches.length === 0;

  return (
    <div className={`flex min-h-[0px] min-w-[0px] flex-1 flex-col ${className ?? ""}`}>
      <div className="mx-[10px] mb-[6px] mt-[10px] flex flex-none items-center gap-[4px]">
        <label
          htmlFor="ui-transcript-search"
          className="flex h-target min-w-[0px] flex-1 items-center gap-[8px] rounded-[22px] bg-raised px-[14px] text-fg-dim"
        >
          <span className="sr-only">Search the transcript</span>
          <IconSearch />
          <input
            id="ui-transcript-search"
            ref={searchRef}
            type="text"
            value={w.query}
            onChange={(e) => w.setQuery(e.target.value)}
            onKeyDown={onSearchKey}
            // B4-2: read-only, not disabled, so Ctrl+F can still put the keyboard here and typed letters
            // never reach the tool keys while there is nothing to search.
            readOnly={!hasTranscript}
            aria-disabled={!hasTranscript}
            placeholder="Search, or click a line"
            autoComplete="off"
            spellCheck={false}
            className="min-w-[0px] flex-1 bg-transparent text-body text-fg outline-none placeholder:text-fg-dim aria-disabled:text-disabled aria-disabled:placeholder:text-disabled"
          />
          {w.counter && (
            <span className="flex-none text-meta text-fg-dim" aria-live="polite" aria-label={`Match ${w.counter}`}>
              {w.counter}
            </span>
          )}
          {w.matches.length > 0 && (
            <>
              <button type="button" className="flex-none text-fg-dim hover:text-fg" aria-label="Previous match" title="Previous match (Shift+Enter)" onClick={w.prevMatch}>
                <IconChevronUp />
              </button>
              <button type="button" className="flex-none text-fg-dim hover:text-fg" aria-label="Next match" title="Next match (Enter)" onClick={w.nextMatch}>
                <IconChevronDown />
              </button>
            </>
          )}
        </label>
        <TranscriptCopyMenu lines={w.all} />
      </div>
      {clipper.whisperLine && (
        <p role="status" data-testid="transcript-whisper-line" className="m-[0px] px-[14px] pb-[6px] text-meta text-fg-dim">
          {clipper.whisperLine}
        </p>
      )}

      <div
        id="ui-transcript-lines"
        ref={scrollRef}
        tabIndex={0}
        aria-label="Transcript lines"
        onWheel={() => setFollow(false)}
        className="relative min-h-[0px] flex-1 overflow-y-auto outline-none"
      >
        {loadingTranscript ? (
          <TranscriptWait />
        ) : !hasTranscript && signInHelps && transcript && transcript.length === 0 ? (
          <div role="alert" className="flex flex-col items-center gap-[4px] px-[14px] py-[24px] text-center">
            <p className="m-[0px] text-body text-error">YouTube wouldn’t share the transcript.</p>
            <p className="m-[0px] text-meta text-fg-dim">Signing in often fixes this, and downloads too.</p>
            <div className="mt-[8px] flex gap-[6px]">
              <button type="button" className={PILL_HIT} onClick={() => openSignIn()}>
                <span className={PRIMARY_PILL}>Sign in</span>
              </button>
              <button type="button" className={PILL_HIT} onClick={retryTranscript}>
                <span className={QUIET_PILL}>Try again</span>
              </button>
            </div>
          </div>
        ) : !hasTranscript ? (
          <p className="m-[0px] px-[14px] py-[8px] text-meta text-fg-dim">
            {transcript && transcript.length === 0
              ? (transcriptError ?? "No transcript available for this video.")
              : info
                ? "No transcript loaded."
                : "Load a video to see its transcript."}
          </p>
        ) : (
          <>
            {w.hasEarlier && (
              <button type="button" className="mx-[10px] mb-[4px] h-[32px] w-[calc(100%-20px)] text-meta text-fg-dim hover:text-fg" onClick={loadEarlier}>
                Earlier in the video
              </button>
            )}

            {noMatches && (
              <p className="m-[0px] px-[14px] pb-[8px] text-meta text-fg-dim">
                No lines match “{w.query.trim()}” anywhere in the transcript.
              </p>
            )}

            {noWordTiming && (
              <p role="alert" className="m-[0px] px-[14px] pb-[8px] text-meta text-fg-dim">
                This video's captions don't carry word-by-word timing, so auto-edit's pause cuts, captions and zooms can't cut this clip.
              </p>
            )}

            <ul className="m-[0px] list-none p-[0px]">
              {w.visible.map((line, k) => {
                const i = w.win.from + k;
                const isUsed = isLineUsed(line, used);
                const isCurrent = i === w.playheadIndex;
                const inDrag = selected !== null && i >= selected.first && i <= selected.last;
                const isActiveMatch =
                  activeMatch !== null && i >= activeMatch.line && i <= activeMatch.endLine;
                const inRange = inDrag || (!isUsed && isInMarkedRange(line, marked));
                return (
                  <li key={i} className="m-[0px] p-[0px]">
                    <button
                      type="button"
                      data-line={i}
                      aria-current={isCurrent ? "true" : undefined}
                      onPointerDown={(e) => onRowPointerDown(e, i)}
                      onPointerMove={(e) => onRowPointerMove(e, i)}
                      onClick={(e) => onRowClick(e, i)}
                      className={
                        "mx-[10px] my-[3px] flex min-h-target w-[calc(100%-20px)] select-none items-baseline gap-[8px] rounded-control px-[10px] py-[8px] text-left text-body leading-[1.35] text-fg " +
                        (inRange ? "bg-ice-tint-10" : "bg-raised") +
                        (isCurrent ? " shadow-[inset_2px_0_0_var(--frost)]" : "") +
                        (isActiveMatch ? " ring-1 ring-inset ring-ice" : "")
                      }
                    >
                      <span className="flex-none text-meta leading-[1.35] text-fg-dim">
                        {formatClock(line.start)}
                      </span>
                      <span data-text className={"min-w-[0px] flex-1 " + (isUsed ? "text-fg-dim" : "")}>
                        {matchLines.has(i) ? highlight(line.text, w.query) : line.text}
                      </span>
                      {isUsed && (
                        <span className="flex-none rounded-chip border border-hairlineStrong px-[6px] text-meta text-fg-dim">
                          used
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>

            {w.hasLater ? (
              <div ref={sentinelRef} className="mt-[8px]">
                <button type="button" className="mx-[10px] h-[32px] w-[calc(100%-20px)] text-meta text-fg-dim hover:text-fg" onClick={loadLater}>
                  Later in the video
                </button>
              </div>
            ) : (
              <p className="m-[0px] px-[14px] py-[8px] text-meta text-fg-dim">
                End of the transcript. Auto-generated by YouTube, may contain errors.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
