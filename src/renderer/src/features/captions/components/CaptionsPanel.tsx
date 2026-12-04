/**
 * File: CaptionsPanel.tsx
 * Path: src/renderer/src/features/captions/components/CaptionsPanel.tsx
 * Description: The Captions panel: the tab's view wired to its controller. Registered second in the right group.
 *   "Auto-caption a video…" lives in the panel header's ··· menu (top right), not in the body.
 */
import { useEffect } from "react";
import { trackCaptionsPanel } from "../utils/autoCaptionStore";
import { usePanelMenuSource } from "../../../modules/layout/hooks/panelMenuStore";
import { useCaptionsController } from "../hooks/useCaptionsController";
import CaptionsTab from "./CaptionsTab";

export default function CaptionsPanel() {
  const c = useCaptionsController();
  useEffect(() => trackCaptionsPanel(), []);
  usePanelMenuSource("captions", [{ key: "auto-caption", label: "Auto-caption a video…", disabled: c.autoCaption.phase === "running" || !c.hasCampaign, onSelect: c.onAutoCaptionPick }]);
  return <CaptionsTab {...c} />;
}
