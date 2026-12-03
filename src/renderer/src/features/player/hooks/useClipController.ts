/**
 * File: useClipController.ts
 * Path: src/renderer/src/features/player/hooks/useClipController.ts
 * Description: The only hook the Clip button calls: whether Clip can run and why not, the click that
 *   makes the clip, Cmd/Ctrl+Enter, and the where-clips-go choice.
 */
import { useEffect, useRef, useState } from "react";
import { useClipperContext } from "../../../modules/clipper/hooks/ClipperContext";
import { usePanelHost } from "../../../modules/layout/hooks/PanelHostContext";
import { useSegmentsState } from "../../../shared/hooks/useSegmentsState";
import { useCampaign } from "../../campaigns/hooks/CampaignContext";
import { useIsTabActive } from "../../workspace/hooks/WorkspaceContext";
import { availableDestinations, clipReason, clipSections, effectiveDestination, sectionsLength } from "../utils/clipDestination";
import { dialogOpen } from "../../../shared/utils/dialogOpen";
import { usePanelLayoutState } from "../../../modules/layout/hooks/usePanelLayoutState";
import { usePickedRange } from "./usePickedRange";
import { autoEditSummary } from "../../settings/utils/autoEdit";
import { useClipDestination } from "./useClipDestination";
import { brandedLocationName } from "../../../shared/utils/campaigns";
import { bankStore, clipsFor } from "../../../shared/utils/bank";
import { requestMake } from "../../../shared/utils/makeRequest";
import { requestEditorSetup } from "../../../shared/utils/editorSetupRequest";

export function useClipController(opts: { listenForKey?: boolean } = {}) {
  const range = usePickedRange();
  const host = usePanelHost();
  const { open: openPanel } = usePanelLayoutState();
  const { segments, bankId } = useSegmentsState();
  const { videoId } = useClipperContext();
  const tabActive = useIsTabActive();
  const { active: activeCampaign } = useCampaign();
  const [destination, setDestination] = useClipDestination();
  const [menuOpen, setMenuOpen] = useState(false);
  const autoEditOn = activeCampaign?.kind !== "location" && !!activeCampaign && autoEditSummary(activeCampaign) !== "Off";

  // Which editors this system offers (Final Cut is not offered on Windows). Until it answers, all.
  const [offered, setOffered] = useState<string[] | undefined>(undefined);
  useEffect(() => {
    let live = true;
    void window.electronAPI?.editor?.installed().then((r) => {
      if (live && r.offered) setOffered(r.offered);
    });
    return () => {
      live = false;
    };
  }, []);

  const { startText, endText } = useClipperContext();
  const hasRange = range !== null;
  const toCut = clipSections(segments, range);
  const reason = clipReason({
    hasRange,
    segments: segments.length,
    totalSeconds: sectionsLength(toCut),
    startSet: startText.trim() !== "",
    endSet: endText.trim() !== "",
    noCampaign: !activeCampaign,
  });

  // B2-9: Ctrl+Enter while Clip is blocked shows the same line the dimmed button shows on hover.
  const [reasonShown, setReasonShown] = useState(false);
  useEffect(() => {
    if (!reasonShown) return;
    const id = window.setTimeout(() => setReasonShown(false), 4000);
    return () => window.clearTimeout(id);
  }, [reasonShown]);
  useEffect(() => {
    if (!reason) setReasonShown(false);
  }, [reason]);

  const clip = () => {
    if (reason) return setReasonShown(true);
    // Liam 26 Nov: a waiting moment loaded on the timeline IS that moment. Clip makes it exactly as its own Clip now does
    // (its name, Making row and Undo), with any edits to its range kept on the moment, never a new clip under a suggested name.
    const loaded = bankId && activeCampaign && videoId ? clipsFor(bankStore.get(), activeCampaign.id, videoId).find((c) => c.id === bankId && c.status === "banked") : undefined;
    if (loaded && activeCampaign && videoId) {
      bankStore.setSegments(activeCampaign.id, videoId, loaded.id, toCut);
      requestMake({ campaignId: activeCampaign.id, videoId, clipId: loaded.id });
    } else host.cutSegments(toCut);
    // Show the clip land: bring Export forward, even when History was in front.
    openPanel("export");
  };
  const clipRef = useRef(clip);
  clipRef.current = clip;

  // Cmd/Ctrl+Enter. Only one Clip button owns the key.
  useEffect(() => {
    if (!opts.listenForKey || !tabActive) return;
    const onKey = (e: KeyboardEvent) => {
      // F3-1: with a drawer or dialog open (Help's search, the report note) the key belongs to it, not to a clip behind it.
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && !dialogOpen()) {
        e.preventDefault();
        clipRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [opts.listenForKey, tabActive]);

  return {
    reason,
    reasonShown,
    clip,
    hasRange,
    destination: activeCampaign?.kind === "location" ? ("folder" as const) : effectiveDestination(destination, autoEditOn),
    autoEditOn,
    /** While a location is active Clip saves to its folder only; the menu says so in place of the editors. */
    savesTo: activeCampaign?.kind === "location" ? brandedLocationName(activeCampaign.name) : null,
    setDestination: (d: Parameters<typeof setDestination>[0]) => {
      if (availableDestinations(offered).find((x) => x.id === d)?.soon) return; // coming soon: not selectable, opens no setup
      setDestination(d);
      setMenuOpen(false);
      // The editor cannot be configured properly without its setup, so the app opens it when it is not set up yet.
      requestEditorSetup(d);
    },
    destinations: availableDestinations(offered),
    menuOpen,
    toggleMenu: () => setMenuOpen((v) => !v),
    closeMenu: () => setMenuOpen(false),
  };
}
