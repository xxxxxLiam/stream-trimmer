/**
 * File: App.tsx
 * Path: src/renderer/src/routes/App.tsx
 * Description: Root layout. Header, three-column workspace (transcript | centre | clips),
 *   footer, and the Phase B mount points. See BUILD-SPEC sections 3 and 12.
 */
import { bankedTwin, showMomentNote } from "../shared/utils/momentNoteStore";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircleFill, ExclamationCircleFill, FolderSymlink, X } from "react-bootstrap-icons";
import { ClipperProvider, useClipperContext } from "../modules/clipper/hooks/ClipperContext";
import { resolveLink } from "../features/workspace/utils/videoList";
import { EditHistoryProvider } from "../features/player/hooks/EditHistoryContext";
import {
  ChannelExportProvider,
  useChannelExportContext,
} from "../features/channelExport/hooks/ChannelExportContext";
import {
  WorkspaceProvider,
  TabActiveProvider,
  useWorkspace,
} from "../features/workspace/hooks/WorkspaceContext";
import CampaignSwitchHost from "../features/campaigns/components/CampaignSwitchHost";
import { CampaignProvider, CampaignTabScope, useCampaign } from "../features/campaigns/hooks/CampaignContext";
import { clearInFlightCut, saveInFlightCut, takeInterruptedCut } from "../shared/utils/inFlightCut";
import { consumeCrashFlag } from "../shared/utils/crashNoteStore";
import { runLaunchSignIn } from "../shared/utils/launchSignIn";
import VersionGate from "../features/updates/components/VersionGate";
import CrashScreenHost from "../features/help/components/CrashScreenHost";
import ErrorBoundary from "../shared/components/ErrorBoundary";
import ChannelDataDrawer from "../features/channelExport/components/ChannelDataDrawer";
import { CHANNEL_DATA_BUILT, useOwnerAccess } from "../shared/utils/ownerGate";
import EditorHandoff, { runAfterCutting } from "../features/handoff/components/EditorHandoff";
import {
  DEFAULT_EDITOR_SETTINGS,
  normalizeEditorSettings,
  type EditorHandoffSettings,
  type SessionClip,
} from "../shared/utils/fcpxml";
import { annotateDownload, getDownloads } from "../shared/utils/downloads";
import { captionWordsInRanges } from "../shared/utils/transcriptWords";
import { widenForScript } from "../shared/utils/scriptPlan";
import type { ScriptSection } from "../../../common/utils/scriptCuts";
import { referencedVideos } from "../shared/utils/videoRecords";
import { activityStore } from "../shared/utils/videoActivity";
import { markerMemory } from "../features/markers/utils/markerMemory";
import { addSessionClip, sessionClipsFor, type SessionClipsByCampaign } from "../shared/utils/handoff";
import { readSetting, writeSetting } from "../shared/utils/persist";
import { bankStore, clipsFor, type BankedClip } from "../shared/utils/bank";
import { clipNameFor } from "../features/clips/utils/cutNaming";
import { createSerialQueue } from "../features/clips/utils/serialQueue";
import { pickedRangeOf } from "../features/player/utils/pickedRange";
import { clipSections, effectiveDestination } from "../features/player/utils/clipDestination";
import { parseProbe, type RawProbe } from "../shared/utils/fcpxml";
import { buildAutoEditPayload } from "../shared/utils/autoEditPayload";
import { burnStyleFor, loadCaptionStyles } from "../shared/utils/captionStyles";
import { autoEditActive, autoEditSummary } from "../features/settings/utils/autoEdit";
import { matchingMoment } from "../features/clips/utils/finishBankedCut";
import { CLIP_PADDING_SEC, padSections } from "../features/clips/utils/padSections";
import { getNextClipName } from "../modules/layout/hooks/useNextClipName";
import { usePanelLayoutState } from "../modules/layout/hooks/usePanelLayoutState";
import { tabDomId } from "../modules/layout/components/PanelTabStrip";
import { dialogOpen } from "../shared/utils/dialogOpen";
import { setMakingClipId, setMakingName } from "../shared/utils/clipNameStore";
import { setCutAttempt } from "../shared/utils/cutAttempt";
import OverlayLoader from "../shared/components/OverlayLoader";
import DragOutHandle from "../shared/components/DragOutHandle";
import { useSegmentsState } from "../shared/hooks/useSegmentsState";
import type { Segment } from "../shared/utils/segments";
import {
  endLaunchCheck,
  restoreConnection,
  sweepBrowsers,
  useYouTubeConnection,
} from "../shared/utils/youtubeConnection";
// Shell
import TopBar from "../modules/layout/components/TopBar";
import ExportBar from "../features/player/components/ExportBar";
import { TimelineControllerProvider } from "../features/player/hooks/TimelineControllerContext";
import { useSignInSignalEffects } from "../modules/layout/hooks/useSignInSignalEffects";
import SettingsRestoredNote from "../features/settings/components/SettingsRestoredNote";
import StartFreshPrompt from "../features/start/components/StartFreshPrompt";
import TipCard from "../features/tips/components/TipCard";
import { useTipsController } from "../features/tips/hooks/useTipsController";
import ImportDrawer from "../features/import/components/ImportDrawer";
import { usePasteRoutingEffects } from "../modules/layout/hooks/usePasteRoutingEffects";
import { isLikelyChannelUrl } from "../features/channelExport/utils/channel";
import { useAudioLanguageState } from "../modules/layout/hooks/useAudioLanguageState";
import { nameForLanguage, planLanguages } from "../shared/utils/audioLanguages";
import type { MenuItem } from "../modules/layout/components/PopoverMenu";
import PanelWorkspace from "../modules/layout/components/PanelWorkspace";
import { addFlagTo } from "../shared/hooks/useFlagsState";
import PanelsMenu from "../modules/layout/components/PanelsMenu";
import { PanelHostProvider, type PanelHost } from "../modules/layout/hooks/PanelHostContext";
import { getClipDestination } from "../features/player/hooks/useClipDestination";
import { settingsWithDestination } from "../features/player/utils/clipDestination";
// Phase B mount points. Replace the files, never this wiring.
import CampaignMenu from "../features/campaigns/components/CampaignMenu";
import HelpDrawer from "../features/help/components/HelpDrawer"; // B6, right drawer
import { useDayHost } from "../features/workspace/hooks/useDayHost";
import SymbolsDialog from "../features/symbols/components/SymbolsDialog"; // browser fallback of the Symbols window
import CampaignStart from "../features/campaigns/components/CampaignStart";
import SettingsDrawer from "../features/settings/components/SettingsDrawer";
import { START_AT_SIGNIN } from "../features/settings/hooks/useSettingsController";
import { editorStartAt, markSeen, needsEditorSetup, type SetupSeen } from "../features/settings/utils/editorSetup";
import { onEditorSetupRequest } from "../shared/utils/editorSetupRequest";
import { folderStartAt, onFolderSetupRequest } from "../shared/utils/folderSetupRequest";
import ColdStartScreen from "../features/start/components/ColdStartScreen";

/** Where clips go is chosen in the Clip arrow menu only; it decides what happens after a clip is saved. */
function withDestination(settings: EditorHandoffSettings, isLocation = false): EditorHandoffSettings {
  // A location (B-roll, sound effects, music) has one destination, its folder: no editor project, whatever is ticked.
  return settingsWithDestination(settings, isLocation ? "folder" : getClipDestination());
}

const EDITOR_KEY = "clipper.editorHandoff";

/** "After cutting" settings, kept per campaign beside the other campaign fields. */
/** A campaign with no Final Cut settings yet has the default layout (A) until it chooses: it never follows the layout another campaign picked. */
function editorSettingsOf(raw: unknown): EditorHandoffSettings {
  return normalizeEditorSettings(raw);
}

function useEditorSettings(campaignId: string | null) {
  const [all, setAll] = useState<Record<string, unknown>>(() =>
    readSetting<Record<string, unknown>>(EDITOR_KEY, {}),
  );
  const settings: EditorHandoffSettings = campaignId
    ? editorSettingsOf(all[campaignId])
    : DEFAULT_EDITOR_SETTINGS;
  const setSettings = useCallback(
    (next: EditorHandoffSettings) => {
      if (!campaignId) return;
      setAll((prev) => {
        const merged = { ...prev, [campaignId]: next };
        writeSetting(EDITOR_KEY, merged);
        return merged;
      });
    },
    [campaignId],
  );
  // Any campaign's settings, for the Settings drawer (every campaign's Final Cut fields show there).
  const settingsFor = useCallback((id: string) => editorSettingsOf(all[id]), [all]);
  const setSettingsFor = useCallback((id: string, next: EditorHandoffSettings) => {
    setAll((prev) => {
      const merged = { ...prev, [id]: next };
      writeSetting(EDITOR_KEY, merged);
      return merged;
    });
  }, []);
  return [settings, setSettings, settingsFor, setSettingsFor] as const;
}

/** True when a saved clip's detail says it came out at 360p: a session that YouTube ended (the toast then offers the sign-in). */
export function lowQualityDetail(detail: string | undefined): boolean {
  return /at 360p\b/.test(detail ?? "");
}

export const SAVED_TOAST_MS = 10000;

function SavedToast({ onSignIn }: { onSignIn?: () => void }) {
  const { savedNotice, dismissSavedNotice, revealSaved, isElectron } =
    useClipperContext();
  // It goes by itself after a while (A2-8), and sits above the footer so it never covers the sign-in pill.
  useEffect(() => {
    if (!savedNotice) return;
    const t = window.setTimeout(dismissSavedNotice, SAVED_TOAST_MS);
    return () => window.clearTimeout(t);
  }, [savedNotice, dismissSavedNotice]);
  const isFailed = savedNotice?.kind === "auto-caption-failed";
  const canReveal = isElectron && !isFailed && Boolean(savedNotice?.path);
  return (
    <AnimatePresence>
      {savedNotice && (
        <motion.div
          key="dl-toast"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          className={`fixed bottom-[88px] left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-panel border px-4 py-3 shadow-panel surface-raised ${isFailed ? "border-error" : "border-hairline"}`}
          role="status"
        >
          {isFailed ? (
            <ExclamationCircleFill size={16} className="shrink-0 text-error" />
          ) : (
            <CheckCircleFill size={16} className="shrink-0 text-accent" />
          )}
          {!isFailed && (
            <DragOutHandle
              path={savedNotice.path}
              isElectron={isElectron}
              label={savedNotice.label}
            />
          )}
          <div className="flex min-w-0 flex-col">
            <span className={`text-body font-medium ${isFailed ? "text-error" : "text-fg"}`}>
              {savedNotice.kind === "comments"
                ? "Comments exported"
                : savedNotice.kind === "auto-caption"
                  ? "Captions added"
                  : savedNotice.kind === "auto-caption-failed"
                    ? "Auto-caption didn't finish"
                    : "Clip saved"}
            </span>
            <span className="max-w-[220px] truncate text-meta text-fg-dim">
              {savedNotice.label}
            </span>
            {savedNotice.detail && (
              <span className="max-w-[260px] text-meta text-fg-dim">
                {savedNotice.detail}
              </span>
            )}
          </div>
          {onSignIn && lowQualityDetail(savedNotice.detail) && (
            <button type="button" onClick={onSignIn} className="btn ml-1 shrink-0">
              Sign in again
            </button>
          )}
          {canReveal && (
            <button
              type="button"
              onClick={revealSaved}
              className="btn ml-1 shrink-0"
            >
              <FolderSymlink size={16} />
              <span>Open folder</span>
            </button>
          )}
          <button
            type="button"
            onClick={dismissSavedNotice}
            className="icon-btn"
            aria-label="Dismiss"
          >
            <X size={16} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const NO_CHANNEL = { exporting: false, channelUrl: "", cancelExport: () => {}, setChannelUrl: (_url: string) => {} };

/**
 * Channel exporter state. CHANNEL_DATA_BUILT is a compile-time constant, so in a
 * public build the context, hook and their endpoint strings are dropped from the
 * bundle (the branch never changes at run time, so hook order is stable).
 */
function useChannelState() {
  return CHANNEL_DATA_BUILT ? useChannelExportContext() : NO_CHANNEL;
}

function ChannelBoundary({ children }: { children: ReactNode }) {
  return CHANNEL_DATA_BUILT ? <ChannelExportProvider>{children}</ChannelExportProvider> : <>{children}</>;
}

/** Publishes this tab's title and busy state up to the workspace tab strip. */
function TabReporter({ id }: { id: string }) {
  const { info, downloading, exportingComments, loadingInfo, cancelDownload } =
    useClipperContext();
  const { exporting, channelUrl, cancelExport } = useChannelState();
  const { reportTab } = useWorkspace();
  const title = info?.title || (channelUrl ? channelUrl : "");
  const busy = downloading || exportingComments || loadingInfo || exporting;
  const cancelRef = useRef<() => void>(() => {});
  cancelRef.current = () => {
    cancelDownload();
    cancelExport();
  };
  useEffect(() => {
    reportTab(id, {
      title,
      busy,
      cancel: () => cancelRef.current(),
    });
  }, [id, title, busy, reportTab]);
  return null;
}

function Layout({ active }: { active: boolean }) {
  const wsTabs = useWorkspace();
  const {
    exportingComments,
    revealLastSaved,
    isElectron,
    saveDir,
    setSaveDir,
    format,
    quality,
    setFormat,
    setQuality,
    videoId,
    url: sourceUrl,
    info,
    loadingInfo,
    download,
    downloads,
    duration,
    setStartText,
    setEndText,
    startText,
    endText,
    start: rangeStart,
    end: rangeEnd,
    validationError,
    setUrl,
    flushAutoLoad,
    transcript,
    ensureTranscript,
    getTranscript,
  } = useClipperContext();
  const {
    active: campaign,
    folders,
    update,
    recordUse,
    forgetUse,
    pickClipsDir,
    pickDataDir,
  } = useCampaign();
  // A campaign or location that saves sound only sends every clip as M4A; leaving it puts the format back.
  const soundOnly = campaign?.soundOnly === true;
  useEffect(() => {
    setFormat((f) => (soundOnly ? "m4a" : f === "m4a" ? "mp4" : f));
  }, [soundOnly, setFormat]);
  const { playhead, segments: tabSegments, clear: clearSegments } = useSegmentsState();
  // A link opening while other videos are open keeps the workspace on screen (board 03.1.4); only the very first video opens from the start screen.
  const openingBesideOthers = !info && loadingInfo && wsTabs.tabs.filter((t) => t.url).length > 1;
  useSignInSignalEffects();
  const [channelOpen, setChannelOpen] = useState(false);
  const channel = useChannelState();
  const [helpOpen, setHelpOpen] = useState(false);
  const [symbolsOpen, setSymbolsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  // Tips never open beside the first-run campaign prompt: they wait for a campaign (or for the prompt to be dismissed).
  // Only the open video shows tips; a hidden video must not run the timer or point at its own controls.
  const [campaignPromptDismissed, setCampaignPromptDismissed] = useState(false);
  const tips = useTipsController(!!info && active && (!!campaign || campaignPromptDismissed));
  const [importText, setImportText] = useState<string | null>(null);
  // "<Campaign> settings" in the campaign menu opens the drawer on that campaign.
  const [settingsStartAt, setSettingsStartAt] = useState<string | null>(null);
  // A tab with no campaign is offered one, once. Dismissing is remembered for this tab so
  // nobody is nagged: someone who just wants to paste a link and cut once never set a
  // campaign up, and that is a legitimate way to use the app.


  const ownerAccess = useOwnerAccess();
  const channelAvailable = CHANNEL_DATA_BUILT && ownerAccess;

  const [editorSettings, setEditorSettings, editorSettingsFor, setEditorSettingsFor] = useEditorSettings(campaign?.id ?? null);
  // Which audio languages the next Clip makes, remembered per campaign. No dubs: one plain clip.
  const [audioSel, setAudioSel] = useAudioLanguageState(campaign?.id ?? null);
  const languagePlans = useMemo(() => planLanguages(info?.audioTracks, audioSel), [info?.audioTracks, audioSel]);
  const languagePlansRef = useRef(languagePlans);
  languagePlansRef.current = languagePlans;
  // Clips cut this session, kept per campaign: the panel's Export / Send all / Copy file path read
  // only the ACTIVE campaign's list, so another client's clips are never offered, or sent.
  const [sessionByCampaign, setSessionByCampaign] = useState<SessionClipsByCampaign<SessionClip>>({});
  const sessionClips = useMemo(
    () => sessionClipsFor(sessionByCampaign, campaign?.id ?? null) as SessionClip[],
    [sessionByCampaign, campaign?.id],
  );
  const editorRef = useRef(editorSettings);
  editorRef.current = editorSettings;

  // Loading video info renders inline; the overlay is reserved for the
  // blocking comment export.
  const overlayVisible = active && exportingComments;

  const closeHelp = useCallback(() => {
    setHelpOpen(false);
  }, []);
  const closeSymbols = useCallback(() => setSymbolsOpen(false), []);
  const closeSettings = useCallback(() => {
    setSettingsOpen(false);
    setSettingsStartAt(null);
  }, []);

  // Switching campaign re-points the saving folder. The clips
  // folder lives on the campaign; the clipper still saves to its own saveDir, so mirror it.
  useEffect(() => {
    if (isElectron && folders.clipsDir && folders.clipsDir !== saveDir) {
      setSaveDir(folders.clipsDir);
    }
  }, [isElectron, folders.clipsDir, saveDir, setSaveDir]);

  const campaignId = campaign?.id ?? null;

  // Once a clip is saved: remember it for the session batch and run the campaign's
  // "After cutting" choice. Never blocks or fails the cut itself.
  // `settings` are the ones in force when the cut STARTED: a switch while it runs must not apply
  // the new campaign's "After cutting" choice to this campaign's clip.
  const recordSaved = useCallback(
    (
      clipId: string,
      label: string | undefined,
      segments: Segment[],
      projectName?: string,
      groupId?: string,
      parentId?: string,
      audioLanguage?: string,
      autoEdited?: boolean,
      downloadSegments?: Segment[],
      vertical?: boolean,
      // The transcript settled by cutClip/cutBankedNow right before this cut started, so a transcript
      // still loading when Clip was pressed (whisper.cpp word timing can run well past the cut itself on
      // a long source) never silently drops captionWords — see [[fcpxml-builtin-title-bugs]]-adjacent bug.
      resolvedTranscript?: typeof transcript,
      // Script cuts: where each section sits in the joined file (see scriptPlan.ts's widenForScript).
      scriptSections?: ScriptSection[],
      // The import's hook line: a white box over the clip's first seconds in Final Cut.
      hook?: string,
    ): SessionClip | null => {
      const newest = getDownloads().find((d) => d.kind === "clip");
      const finishedVideoNow =
        !!campaign && campaign.kind !== "location" && effectiveDestination(getClipDestination(), autoEditSummary(campaign) !== "Off") === "video";
      if (newest) {
        annotateDownload(newest.id, {
          campaign: campaign?.name,
          campaignId: campaign?.id,
          // A clip and its language copies share one id, so Undo takes them all (the session clip
          // keeps the per-language id).
          clipId: groupId ?? clipId,
          segments: segments.map((s) => ({ start: s.start, end: s.end })),
          seconds: segments.reduce((sum, s) => sum + (s.end - s.start), 0),
          videoId: videoId ?? undefined,
          videoTitle: info?.title,
          startSec: segments[0]?.start,
          // Auto-edit on with Finished video ticked: History says so. Plain clips keep today's rows.
          finishedVideo: finishedVideoNow ? true : undefined,
        });
      }
      const saved = getDownloads().find((d) => d.kind === "clip" && d.path);
      if (!saved) return null; // browser download: no file path to hand on
      // A finished video's own length (after cuts) is read from the file itself, never worked out from the ranges.
      if (newest?.id === saved.id && finishedVideoNow) {
        const entryId = saved.id;
        void window.electronAPI?.editor
          ?.probe(saved.path)
          .then((r) => {
            if (!r.ok) return;
            const sec = parseProbe(r as unknown as RawProbe).durationSec;
            if (Number.isFinite(sec) && sec > 0) annotateDownload(entryId, { finishedSeconds: sec });
          })
          .catch(() => undefined);
      }
      // Only when the open video's own transcript carries per-word times: a caption title built
      // from whole-line text would misplace every word's own timing, so there is no fallback.
      // `useTranscriptQueries` drops the fetch's `wordTimings` flag, so a line's own `words` is
      // the only signal left that this transcript carries word-level times.
      const liveTranscript = resolvedTranscript ?? transcript;
      const captionWords =
        liveTranscript && liveTranscript.some((l) => l.words && l.words.length > 0)
          ? captionWordsInRanges(liveTranscript, downloadSegments ?? segments)
          : undefined;
      const clip: SessionClip = {
        id: clipId,
        label,
        path: saved.path,
        projectName: projectName?.trim() || undefined,
        segments: segments.map((s) => ({ start: s.start, end: s.end })),
        sourceUrl: videoId ? `https://www.youtube.com/watch?v=${videoId}` : sourceUrl || undefined,
        sourceTitle: info?.title || undefined,
        cutAt: Date.now(),
        ...(parentId ? { parentId } : {}),
        ...(captionWords && captionWords.length > 0 ? { captionWords } : {}),
        ...(hook?.trim() ? { hook: hook.trim() } : {}),
        ...(scriptSections ? { scriptSections, ...(downloadSegments ? { downloadSegments: downloadSegments.map((s) => ({ start: s.start, end: s.end })) } : {}) } : {}),
        // The vertical flag rides on every clip, baked or not: a clip cut straight to Final Cut (never baked, so
        // `autoEdited` is false) is the one that needs it, as the handoff runs the face track from this flag.
        // Inside the autoEdited block it was dropped there, so Liam's Final Cut exports never had a crop pan.
        ...(vertical ? { vertical: true } : {}),
        ...(autoEdited
          ? {
              autoEdited: true,
              format,
              quality,
              ...(audioLanguage ? { audioLanguage } : {}),
              ...(downloadSegments ? { downloadSegments: downloadSegments.map((s) => ({ start: s.start, end: s.end })) } : {}),
            }
          : {}),
      };
      setSessionByCampaign((prev) => addSessionClip(prev, campaign?.id ?? null, clip));
      return clip;
    },
    [videoId, sourceUrl, campaign?.id, campaign?.name, info?.title, transcript, format, quality],
  );

  // One hand-off per clip: the original and every language copy go to the editor together, as one export.
  const handOff = useCallback(
    (clips: SessionClip[], settings: EditorHandoffSettings) => {
      if (clips.length === 0) return;
      void runAfterCutting(settings, {
        campaignId: campaign?.id ?? null,
        campaignName: campaign?.name,
        sourceTitle: info?.title,
        clipsDir: folders.clipsDir || saveDir || undefined,
        clips,
      }).catch(() => {});
    },
    [campaign?.id, campaign?.name, info?.title, folders.clipsDir, saveDir],
  );

  // Cut: the clip's name (typed on the lane, else suggested) is the file's name, the row's name and
  // the editor project's name. Marked sections get 1 second at both ends; the
  // ranges recorded as used are the marked ones. A range that is a waiting moment marks it cut.
  // Auto-edit on with Finished video ticked: what the engine bakes in. Never for a location, and never for a
  // dub track (Liam, 3 Dec: dub clips are not pause-cut). Nothing to bake = undefined = today's download.
  const autoEditFor = useCallback(
    // `resolvedTranscript`: the transcript cutClip/cutBankedNow settled right before this cut
    // started, not the (possibly still-loading) one from render time — see recordSaved's own note.
    (sections: Segment[], language: string | undefined, resolvedTranscript?: typeof transcript) => {
      if (language || !campaign || !autoEditActive(campaign)) return undefined;
      if (effectiveDestination(getClipDestination(), autoEditSummary(campaign) !== "Off") !== "video") return undefined;
      return buildAutoEditPayload({
        transcript: (resolvedTranscript ?? transcript) ?? undefined,
        sections: sections.map((s) => ({ start: s.start, end: s.end })),
        pauseSetting: campaign.pauseSetting,
        captionsOn: campaign.captionsOn,
        captionChars: campaign.captionChars,
        captionWords: campaign.captionWords,
        verticalOn: campaign.verticalOn,
        burnStyle: burnStyleFor(campaign.captionStyleId, loadCaptionStyles()),
      });
    },
    [campaign, transcript],
  );
  // Whether this campaign's Auto-edit could actually need word-timed captionWords (pauses, captions,
  // zooms all read it) — the signal cutClip/cutBankedNow use to decide whether it is worth waiting for
  // a transcript fetch still in flight, rather than racing it on every single Clip press.
  const needsFreshTranscript = useCallback(
    () => !!campaign && campaign.kind !== "location" && autoEditSummary(campaign) !== "Off",
    [campaign],
  );
  // Item 6: whether this clip should carry a vertical crop track, independent of autoEditFor's
  // own destination gate above (which only decides whether the ENGINE bakes a crop into a
  // Finished-video file). A clip cut straight to Final Cut never has the engine bake anything, so
  // autoEditFor always returns undefined for it — but EditorHandoff.tsx still needs to know
  // vertical is on so it can compute the crop track itself against the plain file. Tying this to
  // autoEditFor's result silently dropped the vertical crop for every Final Cut clip.
  const verticalFor = useCallback(
    (language: string | undefined) => Boolean(!language && autoEditActive(campaign) && campaign?.verticalOn),
    [campaign],
  );
  const cutClip = useCallback(
    async (segments: Segment[], retryName?: string) => {
      if (!videoId || segments.length === 0) return;
      const cutCampaignId = campaign?.id;
      const startSettings = withDestination(editorRef.current, campaign?.kind === "location");
      // A name already taken in another campaign is no reason to suffix this one: Liam's rule is
      // that the same name only clashes within the same campaign.
      const taken = downloads.filter((d) => d.campaignId === cutCampaignId).map((d) => d.label.replace(/\.[^.]+$/, ""));
      // A retry keeps the failed attempt's name; a new cut takes the lane's, else a suggested one.
      const name = retryName ?? clipNameFor({ candidates: [getNextClipName()], videoTitle: info?.title, taken });
      // Recorded before anything starts: the marks are already cleared, so Retry and Save for later read this.
      setCutAttempt({ name, segments });
      const toCut = padSections(segments, CLIP_PADDING_SEC, duration || undefined);
      setMakingName(name);
      // A range that is a waiting moment is that moment: its id is what the use, the cut mark and Undo all key on.
      const moment = cutCampaignId ? matchingMoment(clipsFor(bankStore.get(), cutCampaignId, videoId), segments) : undefined;
      const groupId = moment?.id ?? name;
      setMakingClipId(moment?.id ?? null);
      // Liam 6 Dec: the range reads as clipped (light, the rest dark) from the moment Clip is pressed; a cancel or a failure takes it back.
      if (cutCampaignId) recordUse(videoId, segments, groupId, cutCampaignId);
      // Saved while it runs, so a quit or crash mid-cut does not lose the range the marks no longer hold (a waiting
      // moment is already in the bank).
      if (cutCampaignId && !moment) saveInFlightCut({ campaignId: cutCampaignId, videoId, name, segments });
      // A transcript still loading when Clip was pressed (whisper.cpp word timing can run well past
      // the cut itself on a long source) must not silently drop every auto-edit: wait for it here,
      // once, rather than let autoEditFor/recordSaved race the fetch each against a stale closure.
      const freshTranscript = needsFreshTranscript() ? (await getTranscript()).lines : transcript;
      // One clip per ticked language: the original keeps the plain name, a dub adds its tag.
      let madeAny = false;
      const made: SessionClip[] = [];
      try {
        for (const plan of languagePlansRef.current) {
          const fileName = nameForLanguage(name, plan);
          const autoEdit = autoEditFor(toCut, plan.language, freshTranscript);
          const ok = await download({ segments: toCut, clipId: fileName, audioLanguage: plan.language, autoEdit });
          if (!ok) break;
          if (!madeAny && cutCampaignId && moment) bankStore.markCut(cutCampaignId, videoId, moment.id);
          madeAny = true;
          const saved = recordSaved(fileName, undefined, segments, undefined, groupId, made[0]?.id, plan.language, Boolean(autoEdit), toCut, verticalFor(plan.language), freshTranscript);
          if (saved) made.push(saved);
        }
      } finally {
        clearInFlightCut();
        if (!madeAny && cutCampaignId) forgetUse(videoId, groupId, cutCampaignId);
        handOff(made, startSettings);
        setMakingName(null);
        setMakingClipId(null);
      }
    },
    [videoId, campaign, info?.title, downloads, duration, download, recordUse, forgetUse, recordSaved, handOff, autoEditFor, verticalFor, needsFreshTranscript, getTranscript, transcript],
  );
  // Clips are made one after another. Pressing Clip hands the marked sections over and clears them at
  // once, so the next clip can be marked while this one is making (a failed clip has its own Retry).
  const cutQueue = useRef(createSerialQueue());
  // A cut that was cut off by a quit or a crash: its range comes back as a waiting moment, name kept.
  useEffect(() => {
    const cut = takeInterruptedCut();
    if (cut) forgetUse(cut.videoId, cut.name, cut.campaignId);
    if (cut) bankStore.importClips(cut.campaignId, cut.videoId, [{ line: 1, id: null, label: cut.name, segments: cut.segments }]);
  }, []);
  const cutMarked = (segs: Segment[]) => {
    void cutQueue.current.enqueue(() => cutClip(segs));
    clearSegments();
    setStartText("");
    setEndText("");
  };

  // Clip bank: cut every segment of a banked clip as ONE file named after the bank id.
  // The column marks it cut and records the used ranges itself once this resolves true.
  const cutBankedNow = useCallback(
    async (clip: BankedClip, projectName?: string): Promise<boolean> => {
      if (clip.segments.length === 0) return false;
      const startSettings = withDestination(editorRef.current, campaign?.kind === "location");
      const baseId = projectName?.trim() || clip.id;
      let madeAny = false;
      const made: SessionClip[] = [];
      // The Making row names the clip in hand, and it is out of Waiting only while this runs (a stop puts it back).
      setMakingName(baseId);
      setMakingClipId(clip.id);
      const usedCampaign = campaign?.id;
      if (usedCampaign && videoId) recordUse(videoId, clip.segments, clip.id, usedCampaign);
      // Same wait as cutClip: a moment made the instant its transcript's word timing finishes loading
      // must not lose its auto-edit to the race.
      const freshTranscript = needsFreshTranscript() ? (await getTranscript()).lines : transcript;
      try {
        for (const plan of languagePlansRef.current) {
          // A section with a script is downloaded a little wider, so a first or last word on the
          // boundary is never clipped; the trim back to the script's words happens at the hand-off.
          const scripted = autoEditActive(campaign) ? widenForScript(clip.segments, duration) : null;
          const toCut = scripted ? scripted.segments : clip.segments;
          const autoEdit = autoEditFor(toCut, plan.language, freshTranscript);
          const ok = await download({ segments: toCut, clipId: nameForLanguage(baseId, plan), audioLanguage: plan.language, autoEdit });
          if (!ok) break;
          madeAny = true;
          // The Final Cut clip carries the clip's name, the file's, not the bank id.
          const saved = recordSaved(nameForLanguage(baseId, plan), undefined, clip.segments, projectName, clip.id, made[0]?.id, plan.language, Boolean(autoEdit), scripted ? toCut : undefined, verticalFor(plan.language), freshTranscript, scripted && !plan.language ? scripted.sections : undefined, !plan.language ? clip.hook : undefined);
          if (saved) made.push(saved);
        }
      } finally {
        if (!madeAny && usedCampaign && videoId) forgetUse(videoId, clip.id, usedCampaign);
        handOff(made, startSettings);
        setMakingName(null);
        setMakingClipId(null);
      }
      return madeAny;
    },
    [download, videoId, campaign?.id, recordUse, forgetUse, recordSaved, handOff, campaign?.kind, autoEditFor, verticalFor, needsFreshTranscript, getTranscript, transcript, duration],
  );
  // The same line as Clip: a banked moment made while a clip is making waits its turn.
  const cutBanked = (clip: BankedClip, projectName?: string) => cutQueue.current.enqueue(() => cutBankedNow(clip, projectName));

  // Shell-level shortcuts (BUILD-SPEC section 12). Active tab only.
  const revealRef = useRef(revealLastSaved);
  revealRef.current = revealLastSaved;
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      const k = e.key.toLowerCase();
      if (k === "/" && !e.shiftKey) {
        e.preventDefault();
        // F4-2: one right drawer at a time, as the Help button does.
        setSettingsOpen(false);
        setHelpOpen((v) => !v);
      } else if (k === ";" && !e.shiftKey) {
        e.preventDefault();
        setSymbolsOpen((v) => !v);
      } else if (k === "," && !e.shiftKey) {
        e.preventDefault();
        setHelpOpen(false);
        setSettingsOpen((v) => !v);
      } else if (k === "b" && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        addMomentRef.current();
      } else if (k === "r" && !e.shiftKey) {
        e.preventDefault();
        revealRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);

  const { open: openPanelById } = usePanelLayoutState();
  const settingsDrawer = (
    <SettingsDrawer
      open={settingsOpen}
      onClose={closeSettings}
      onOpenCaptions={() => {
        closeSettings();
        openPanelById("captions");
      }}
      startAt={settingsStartAt}
      videoTitle={info?.title}
      tracks={info?.audioTracks}
      editor={{ settingsFor: editorSettingsFor, onChange: setEditorSettingsFor }}
    />
  );
  const dayHost = useDayHost();
  // The end card's buttons: show the panel (open and brought forward) and put the keyboard on its tab.
  const focusPanel = (id: "export" | "videos") => {
    openPanelById(id);
    window.setTimeout(() => document.getElementById(tabDomId(id))?.focus(), 0);
  };
  // Ctrl/Cmd+F from anywhere: bring the Transcript tab forward and put the keyboard in its search box.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.key.toLowerCase() !== "f") return;
      if (dialogOpen()) return;
      e.preventDefault();
      openPanelById("transcript");
      window.setTimeout(() => {
        const box = document.getElementById("ui-transcript-search") as HTMLInputElement | null;
        box?.focus();
        box?.select();
      }, 0);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openPanelById]);
  // Add a moment / Ctrl B: bank what is marked now (a just-marked In and Out, else the committed
  // sections), waiting, under the lane's name or a suggested one. The marks stay, so Clip still works.
  const addMoment = () => {
    if (!campaign?.id || !videoId) return;
    const range = pickedRangeOf({ startText, endText, start: rangeStart, end: rangeEnd, validationError });
    const sections = clipSections(tabSegments, range);
    if (sections.length === 0) {
      showMomentNote("Mark a part first.");
      return;
    }
    const banked = clipsFor(bankStore.get(), campaign.id, videoId);
    // The same range is not added a second time (nor does it rename the one that is there): say so instead.
    const twin = bankedTwin(banked, sections);
    if (twin) {
      showMomentNote(`Already saved as ${twin.label || "a clip"}.`);
      return;
    }
    // A name already taken in another campaign is no reason to suffix this one: Liam's rule is
    // that the same name only clashes within the same campaign.
    const taken = [...downloads.filter((d) => d.campaignId === campaign.id).map((d) => d.label.replace(/\.[^.]+$/, "")), ...banked.map((c) => c.label)];
    const label = clipNameFor({ candidates: [getNextClipName()], videoTitle: info?.title, taken });
    bankStore.importClips(campaign.id, videoId, [{ line: 1, id: null, label, segments: sections }]);
    showMomentNote(`Saved for later as ${label}.`);
  };
  const addMomentRef = useRef(addMoment);
  addMomentRef.current = addMoment;
  const openSignIn = () => {
    // Sign-in is a setting, so it lives in Settings (Liam, 25 Nov), not in Help.
    setSettingsStartAt(START_AT_SIGNIN);
    setHelpOpen(false);
    setSettingsOpen(true);
  };
  const panelHost: PanelHost = {
    playhead,
    cutSegments: cutMarked,
    cutAgain: (segs, name) => void cutQueue.current.enqueue(() => cutClip(segs, name)),
    cutBanked,
    openSymbols: () => setSymbolsOpen(true),
    openImport: (text) => setImportText(text ?? ""),
    openSignIn,
    addMoment,
    addMarker: () => {
      if (videoId) addFlagTo(videoId, playhead);
    },
    openChannel: (url) => {
      if (url) channel.setChannelUrl(url);
      setChannelOpen(true);
    },
    editorHandoff: {
      settings: editorSettings,
      onChange: setEditorSettings,
      campaignId: campaign?.id ?? null,
      campaignName: campaign?.name,
      sourceTitle: info?.title,
      clipsDir: folders.clipsDir || saveDir || undefined,
      clips: sessionClips,
      settingsFor: editorSettingsFor,
    },
    // Not wired yet: the videos list (Left panels) provides the next video, and the campaign form
    // (Settings) provides the daily quota. Until then the end card says "Nothing waiting".
    day: dayHost.day,
    onNextVideo: dayHost.onNextVideo,
    onOpenBank: () => focusPanel("export"),
    onOpenVideo: () => focusPanel("videos"),
  };

  // Overlays that are not panels. They stay one key (and one Panels menu row) away.
  const overlayItems: MenuItem[] = [
    ...(CHANNEL_DATA_BUILT && channelAvailable
      ? [{ key: "channel", label: "Channel data", onSelect: () => setChannelOpen((v) => !v) } as MenuItem]
      : []),
  ];
  // The campaign menu's "<Campaign> settings" row calls this. The Start, Settings and Help build
  // swaps in its campaign form here; until then the menu falls back to its own inline form.
  // One global paste handler: a video link opens it, rows with times and a channel link go to the
  // Import and Channel data surfaces (wired by the Start, Settings and Help build).
  usePasteRoutingEffects(
    active,
    {
      onVideo: (link) => {
        // A link already in Videos opens that video, never a duplicate; from Home a new link is a new video beside the others.
        const hit = resolveLink(link, wsTabs.tabs);
        if (hit.kind === "open" && hit.existingId) {
          if (hit.reopen) wsTabs.setTabDone(hit.existingId, false);
          wsTabs.selectTab(hit.existingId);
          wsTabs.closeHome();
          return;
        }
        if (wsTabs.home) {
          wsTabs.addTab(link);
          wsTabs.closeHome();
          return;
        }
        setUrl(link);
        flushAutoLoad();
      },
      onMoments: (text) => setImportText(text),
      onChannel: (url) => {
        channel.setChannelUrl(url);
        setChannelOpen(true);
      },
    },
    { isChannelUrl: CHANNEL_DATA_BUILT && channelAvailable ? isLikelyChannelUrl : undefined, openVideoId: videoId ?? null },
  );
  const openCampaignSettings = (campaignId: string) => {
    setSettingsStartAt(campaignId);
    setHelpOpen(false);
    setSettingsOpen(true);
  };
  // Auto-caption with no finished-videos folder yet opens this campaign's settings on the Folder row.
  useEffect(() => {
    if (!active) return;
    return onFolderSetupRequest(() => {
      if (!campaign?.id) return;
      setSettingsStartAt(folderStartAt(campaign.id));
      setHelpOpen(false);
      setSettingsOpen(true);
    });
  }, [active, campaign?.id]);
  // Picking an editor in the Clip arrow menu opens that editor's setup for this campaign, unless it is already set up or was skipped.
  useEffect(() => {
    if (!active) return;
    return onEditorSetupRequest((editor) => {
      const seen = readSetting<SetupSeen>("clipper.editorSetupSeen", {});
      const id = campaign?.id ?? null;
      if (!id || !needsEditorSetup(editor, { campaignId: id, fcpLibrary: editorSettingsFor(id).fcpLibrary, seen })) return;
      // Premiere and Resolve have nothing to set, so their page is shown once; Final Cut asks again until a library is set or it is skipped.
      if (editor !== "finalcut") writeSetting("clipper.editorSetupSeen", markSeen(seen, id, editor));
      setSettingsStartAt(editorStartAt(id));
      setHelpOpen(false);
      setSettingsOpen(true);
    });
  }, [active, campaign?.id, editorSettingsFor]);

  // The footer pill and the "Downloaded at 360p" toast both open Help on its sign-in page.

  return (
    <>
      {/* E3-1: every workspace tab mounts this layout, so the window-wide notes belong to the visible one only. */}
      {active && <SettingsRestoredNote />}
      {active && <StartFreshPrompt />}
      
      <OverlayLoader visible={overlayVisible} label="Exporting comments" />
      <main className="flex h-full w-full flex-col overflow-hidden">
        {/* No video open: the cold start screen is the whole window. It replaces the old URL bar. */}
        {(!info && !openingBesideOthers) || (active && wsTabs.home) ? (
          <ColdStartScreen />
        ) : (
        <>
        {/* Only the open video mounts the top bar, drawers, tip card and bottom bar, so there is one Help button,
            one Settings button and one tip on screen however many videos are open. */}
        {active && (
        <TopBar
          helpOpen={helpOpen}
          onToggleHelp={() => {
            setSettingsOpen(false);
            setHelpOpen((v) => !v);
          }}
          settingsOpen={settingsOpen}
          onToggleSettings={() => {
            setSettingsStartAt(null);
            setHelpOpen(false);
            setSettingsOpen((v) => !v);
          }}
          onOpenSymbols={() => (window.electronAPI?.openSymbols ? void window.electronAPI.openSymbols() : setSymbolsOpen(true))}
          panelsMenuExtras={overlayItems}
          channel={
            CHANNEL_DATA_BUILT && channelAvailable
              ? {
                  open: channelOpen,
                  onToggle: () => setChannelOpen((v) => !v),
                  isChannelUrl: isLikelyChannelUrl,
                  onLink: (url) => {
                    channel.setChannelUrl(url);
                    setChannelOpen(true);
                  },
                }
              : undefined
          }
          campaignMenu={<CampaignMenu onOpenSettings={openCampaignSettings} />}
        />
        )}
        <PanelHostProvider value={panelHost}>
        <TimelineControllerProvider>
          <div className="relative flex min-h-0 flex-1 flex-col md:flex-row">
            <PanelWorkspace />
            {active && (
              <>
                <HelpDrawer open={helpOpen} onClose={closeHelp} tips={{ on: tips.on, onReplay: () => { closeHelp(); tips.replay(); }, onShowMe: (steps) => { closeHelp(); tips.startTour(steps); } }} />
                {settingsDrawer}
                <ImportDrawer text={importText} onClose={() => setImportText(null)} />
                {CHANNEL_DATA_BUILT && channelAvailable && <ChannelDataDrawer open={channelOpen} onClose={() => setChannelOpen(false)} />}
                {tips.card && importText === null && !helpOpen && <TipCard {...tips.card} />}
              </>
            )}
          </div>
        {active && (
        <ExportBar
          tracks={info?.audioTracks}
          selectedLanguages={audioSel}
          onSelectLanguages={setAudioSel}
          folder={folders.clipsDir || saveDir || ""}
          onPickFolder={isElectron ? pickClipsDir : undefined}
        />
        )}
        </TimelineControllerProvider>
        </PanelHostProvider>
        </>
        )}
      </main>
      <CampaignStart
        open={active && !!info && !campaign && !campaignPromptDismissed}
        onClose={() => setCampaignPromptDismissed(true)}
        onChosen={() => setCampaignPromptDismissed(true)}
      />
      <SymbolsDialog open={symbolsOpen} onClose={closeSymbols} />
      {active && <SavedToast onSignIn={openSignIn} />}
    </>
  );
}

function Shell() {
  const { tabs, activeId, setTabCampaign } = useWorkspace();
  const { campaigns: allCampaigns } = useCampaign();
  // Once a launch: drop per-video records (Markers memory, last-clipped times) for videos nothing refers to.
  const prunedOnce = useRef(false);
  useEffect(() => {
    if (prunedOnce.current) return;
    prunedOnce.current = true;
    const keep = referencedVideos({ campaigns: allCampaigns, bank: bankStore.get(), downloads: getDownloads(), tabs });
    markerMemory.prune(keep);
    activityStore.prune(keep);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // No background polling. On launch we read the imported cookies.txt once and verify it silently; if that gives
  // no session we quietly try the browsers' own YouTube sign-in, and report the result so the footer pill is right.
  useEffect(() => {
    void runLaunchSignIn({
      restore: restoreConnection,
      sweep: sweepBrowsers,
      report: (usable) => window.electronAPI?.reportBrowserSignIn?.(usable),
    }).finally(endLaunchCheck);
  }, []);

  return (
    <div className="surface-ground flex h-screen w-full flex-col overflow-hidden">
      <CampaignSwitchHost />
      <div className="relative min-h-0 flex-1">
        {tabs.map((tab) => {
          const active = tab.id === activeId;
          return (
            <div
              key={tab.id}
              className="absolute inset-0"
              style={{ display: active ? undefined : "none" }}
            >
              <ClipperProvider>
                <ChannelBoundary>
                  <TabActiveProvider active={active} tabId={tab.id}>
                    <TabReporter id={tab.id} />
                    {/* Each tab keeps its own campaign, so changing it here leaves the others alone. */}
                    <CampaignTabScope
                      campaignId={tab.campaignId}
                      onChange={(cid) => setTabCampaign(tab.id, cid)}
                    >
                      <EditHistoryProvider>
                        <Layout active={active} />
                      </EditHistoryProvider>
                    </CampaignTabScope>
                  </TabActiveProvider>
                </ChannelBoundary>
              </ClipperProvider>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function App() {
  // The window was reloaded by the main process after its page process died: the app opens where it was
  // and Export says so at the top (the note reads the flag once and clears it from the address).
  consumeCrashFlag(window.location.search, (clean) => window.history.replaceState(null, "", `${window.location.pathname}${clean}${window.location.hash}`));
  return (
    <ErrorBoundary fallback={(error) => <CrashScreenHost error={error} />}>
      <VersionGate>
        <WorkspaceProvider>
          <CampaignProvider>
            <Shell />
          </CampaignProvider>
        </WorkspaceProvider>
      </VersionGate>
    </ErrorBoundary>
  );
}
