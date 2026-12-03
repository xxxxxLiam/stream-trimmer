/**
 * File: CaptionsPanel.tsx
 * Path: src/renderer/src/features/captions/components/CaptionsPanel.tsx
 * Description: The Captions panel: the tab's view wired to its controller. Registered second in the right group.
 */
import { useCaptionsController } from "../hooks/useCaptionsController";
import CaptionsTab from "./CaptionsTab";

export default function CaptionsPanel() {
  return <CaptionsTab {...useCaptionsController()} />;
}
