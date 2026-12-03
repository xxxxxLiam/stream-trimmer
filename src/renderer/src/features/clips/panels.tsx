/**
 * File: panels.tsx
 * Path: src/renderer/src/features/clips/panels.tsx
 * Description: Registers the right group's panels (Export, Captions, History) with the shell.
 */
import CaptionsPanel from "../captions/components/CaptionsPanel";
import HistoryPanel from "../downloads/components/HistoryPanel";
import { registerPanel } from "../../modules/layout/utils/panelRegistry";
import ExportPanel from "./components/ExportPanel";

registerPanel({ id: "export", title: "Export", group: "right", component: ExportPanel });
registerPanel({ id: "captions", title: "Captions", group: "right", component: CaptionsPanel });
registerPanel({ id: "history", title: "History", group: "right", component: HistoryPanel });
