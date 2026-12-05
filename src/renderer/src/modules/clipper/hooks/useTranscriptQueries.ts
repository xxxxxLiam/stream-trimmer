/**
 * File: useTranscriptQueries.ts
 * Path: src/renderer/src/modules/clipper/hooks/useTranscriptQueries.ts
 * Description: The transcript: on-demand load, search, the range view, copy and click-to-set-range.
 */
import { isStreamSource } from "../../../shared/utils/videoSource";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatTimestamp, normalizeYouTubeUrl, parseJson, apiUrl, type TranscriptLine, type TranscriptResponse } from "../../../shared/utils/clip";
import { transcriptOutcome, type TranscriptOutcome } from "../../../shared/utils/transcriptOutcome";
import { cookiePayload } from "../../../shared/utils/youtubeConnection";
import { transcriptLinesFromWords } from "../../../shared/utils/phraseLines";
import { cancelWhisperTranscript, pollWhisperTranscript, startWhisperTranscript, whisperStatusLine, type WhisperStatus } from "../../../shared/utils/whisperTranscript";

/** How often the engine is asked how far Clipr's own transcript is. */
export const WHISPER_POLL_MS = 2000;

export function useTranscriptQueries({
  url,
  videoId,
  start,
  end,
  setError,
  setStartText,
  setEndText,
}: {
  url: string;
  videoId: string | null;
  start: number;
  end: number;
  setError: (v: string) => void;
  setStartText: (v: string) => void;
  setEndText: (v: string) => void;
}) {
  const [showTranscript, setShowTranscript] = useState(false);
  // Seek requests are a counter-stamped channel so repeated seeks to the same
  // timestamp still reach the player.
  const [seekRequest, setSeekRequest] = useState<{
    time: number;
    nonce: number;
  } | null>(null);
  const requestSeek = useCallback((time: number) => {
    setSeekRequest((prev) => ({ time, nonce: (prev?.nonce ?? 0) + 1 }));
  }, []);
  const [transcript, setTranscript] = useState<TranscriptLine[] | null>(null);
  const [transcriptError, setTranscriptError] = useState<string | null>(null);
  const [transcriptKind, setTranscriptKind] = useState<string | null>(null);
  const [loadingTranscript, setLoadingTranscript] = useState(false);
  const [transcriptQuery, setTranscriptQuery] = useState("");
  // Clipr's own transcript (Whisper), made in the background for a YouTube video. Once its words arrive they
  // ARE the transcript (the tab, search, copy and the clips' caption words), and YouTube's never replaces them.
  const [whisper, setWhisper] = useState<WhisperStatus | null>(null);
  const whisperDone = useRef(false);

  // Reset transcript whenever the video changes.
  useEffect(() => {
    setTranscript(null);
    setTranscriptError(null);
    setTranscriptKind(null);
    setShowTranscript(false);
    setTranscriptQuery("");
    setWhisper(null);
    whisperDone.current = false;
  }, [videoId]);

  // Start Clipr's own transcript for the open video and follow it until it is done, failed or the video changes.
  useEffect(() => {
    if (!url || !videoId || isStreamSource(videoId)) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const apply = (s: WhisperStatus) => {
      if (stopped) return true;
      setWhisper(s);
      if (s.state === "done" && s.words && s.words.length > 0) {
        whisperDone.current = true;
        setTranscript(transcriptLinesFromWords(s.words));
        setTranscriptError(null);
        setTranscriptKind("whisper");
        return true;
      }
      return s.state === "failed" || s.state === "none";
    };
    const tick = async () => {
      try {
        if (apply(await pollWhisperTranscript(videoId))) return;
      } catch {
        return;
      }
      timer = setTimeout(() => void tick(), WHISPER_POLL_MS);
    };
    void (async () => {
      try {
        if (apply(await startWhisperTranscript(url, videoId))) return;
      } catch {
        return;
      }
      timer = setTimeout(() => void tick(), WHISPER_POLL_MS);
    })();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      void cancelWhisperTranscript(videoId);
    };
  }, [url, videoId]);

  const loadTranscript = useCallback(async (): Promise<TranscriptOutcome> => {
    if (!url) return { lines: [], error: null };
    // Twitch and Kick have no captions to fetch: the transcript says there is none, with no request.
    if (isStreamSource(videoId)) {
      setTranscript([]);
      setTranscriptError(null);
      return { lines: [], error: null };
    }
    setLoadingTranscript(true);
    try {
      const res = await fetch(apiUrl("/api/transcript"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Metadata, captions and comments need the session as much as the
        // download does — without it YouTube answers "Sign in to confirm
        // you're not a bot" and the app looks signed out when it isn't.
        body: JSON.stringify({
          url: normalizeYouTubeUrl(url),
          ...cookiePayload(url),
        }),
      });
      const data = await parseJson<TranscriptResponse>(res);
      const out = transcriptOutcome(data);
      // Clipr's own transcript already in the tab is never replaced by YouTube's.
      if (!whisperDone.current) {
        setTranscript(out.lines);
        setTranscriptError(out.error);
        setTranscriptKind(out.kind ?? null);
      }
      return out;
    } catch {
      const out = transcriptOutcome(null);
      setTranscript(out.lines);
      setTranscriptError(out.error);
      setTranscriptKind(null);
      return out;
    } finally {
      setLoadingTranscript(false);
    }
  }, [url]);

  const toggleTranscript = useCallback(() => {
    setShowTranscript((prev) => {
      const next = !prev;
      if (next && transcript === null) void loadTranscript();
      return next;
    });
  }, [transcript, loadTranscript]);

  /** Try the transcript again now (after a sign-in, or when the person asks). */
  const retryTranscript = useCallback(() => {
    if (loadingTranscript || whisperDone.current) return;
    setTranscript(null);
    setTranscriptError(null);
    setTranscriptKind(null);
    void loadTranscript();
  }, [loadingTranscript, loadTranscript]);

  /** Fetch the transcript once, on demand (used by the Transcript tab). */
  const ensureTranscript = useCallback(() => {
    if (transcript === null && !loadingTranscript) void loadTranscript();
  }, [transcript, loadingTranscript, loadTranscript]);

  /** The transcript for copying: what is loaded, or fetched now. `error` is set only when the fetch failed. */
  const getTranscript = useCallback(
    async (): Promise<TranscriptOutcome> => (transcript !== null ? { lines: transcript, error: transcriptError } : loadTranscript()),
    [transcript, transcriptError, loadTranscript],
  );

  const rangeTranscript = useMemo(() => {
    if (!transcript) return [];
    return transcript.filter((l) => l.end > start && l.start < end);
  }, [transcript, start, end]);

  const filteredTranscript = useMemo(() => {
    const q = transcriptQuery.trim().toLowerCase();
    if (!q) return rangeTranscript;
    return rangeTranscript.filter((l) => l.text.toLowerCase().includes(q));
  }, [rangeTranscript, transcriptQuery]);

  // Full transcript view (search narrows; range only highlights).
  const displayTranscript = useMemo(() => {
    if (!transcript) return [];
    const q = transcriptQuery.trim().toLowerCase();
    if (!q) return transcript;
    return transcript.filter((l) => l.text.toLowerCase().includes(q));
  }, [transcript, transcriptQuery]);

  const rangeTranscriptText = useMemo(
    () => rangeTranscript.map((l) => l.text).join(" "),
    [rangeTranscript],
  );

  const copyTranscript = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(rangeTranscriptText);
    } catch {
      setError("Couldn't copy. Select the text and copy manually.");
    }
  }, [rangeTranscriptText]);

  // Click a transcript line → set its start as clip start, or its end as clip end.
  // Choice: end button uses line.end so "set as end" includes the whole spoken line.
  const setStartFromLine = useCallback(
    (line: TranscriptLine) => setStartText(formatTimestamp(line.start)),
    [],
  );
  const setEndFromLine = useCallback(
    (line: TranscriptLine) => setEndText(formatTimestamp(line.end)),
    [],
  );

  return {
    showTranscript,
    toggleTranscript,
    ensureTranscript,
    getTranscript,
    loadingTranscript,
    transcriptError,
    transcriptKind,
    retryTranscript,
    transcript,
    rangeTranscript,
    filteredTranscript,
    displayTranscript,
    transcriptQuery,
    setTranscriptQuery,
    setStartFromLine,
    setEndFromLine,
    seekRequest,
    requestSeek,
    rangeTranscriptText,
    copyTranscript,
    whisperLine: whisperStatusLine(whisper),
  };
}
