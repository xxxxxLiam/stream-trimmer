/**
 * File: useCaptionsController.ts
 * Path: src/renderer/src/features/captions/hooks/useCaptionsController.ts
 * Description: The Captions tab's state for the open campaign: the cards (Glow Caption plus uploaded styles), the
 *   picked look, the Letters and Words limits, and reading an exported Final Cut title from a chosen or dropped
 *   file. The sample words come from the open video's transcript at the playhead.
 */
import { useCallback, useRef, useState } from "react";
import { useCampaign } from "../../campaigns/hooks/CampaignContext";
import { useClipperContext } from "../../../modules/clipper/hooks/ClipperContext";
import { usePanelHost } from "../../../modules/layout/hooks/PanelHostContext";
import { addCaptionStyle, burnStyleFor, captionCards, captionStyleFor, clampChars, clampWords, finalCutTitleSourceFor, loadCaptionStyles, saveCaptionStyles, type SavedCaptionStyle } from "../../../shared/utils/captionStyles";
import { GLOW_CAPTION_STYLE } from "../../../../../common/utils/burnCaptionStyle";
import { sampleCaption } from "../utils/captionSample";
import { captionPreviewStyle, type CaptionPreviewStyle } from "../utils/captionPreviewStyle";
import { beginAutoCaption, dismissAutoCaption, holdForFolder, panelIsShowing, useAutoCaptionRun } from "../utils/autoCaptionStore";
import { requestFolderSetup } from "../../../shared/utils/folderSetupRequest";
import type { CaptionsTabProps } from "../components/CaptionsTab";

/** The file name off the end of a filesystem path, Windows or POSIX (no node "path" module in the renderer). */
function baseName(filePath: string): string {
  const parts = filePath.split(/[/\\]/);
  return parts[parts.length - 1] || filePath;
}

export function useCaptionsController(): CaptionsTabProps {
  const { active, update, folders } = useCampaign();
  const { transcript, setSavedNotice } = useClipperContext();
  const { playhead } = usePanelHost();
  const [styles, setStyles] = useState<SavedCaptionStyle[]>(() => loadCaptionStyles());
  const [problem, setProblem] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const campaignId = active?.id;
  const run = useAutoCaptionRun();
  const chars = clampChars(active?.captionChars);
  const words = clampWords(active?.captionWords);

  const startRun = useCallback(
    (filePath: string, mode?: "finalcut") => {
      const destDir = folders.clipsDir;
      if (!active?.clipsDir || !destDir) {
        // No finished-videos folder chosen for this campaign: keep the video (and the choice), take the user to the Folder row.
        setProblem("");
        holdForFolder(filePath, mode);
        requestFolderSetup();
        return;
      }
      setProblem("");
      // The panel's own row shows the result either way; the toast is only for when the Captions
      // tab has been switched away from — which is just as likely for the Final Cut (.srt) path
      // as for the burned-in one, so both need it (Liam's "I don't even know if it's done").
      const onFinish = (res: { ok?: boolean; outputPath?: string; error?: string } | undefined) => {
        if (panelIsShowing()) return;
        if (res?.ok && res.outputPath) setSavedNotice({ kind: "auto-caption", path: res.outputPath, label: baseName(res.outputPath) });
        else setSavedNotice({ kind: "auto-caption-failed", path: "", label: baseName(filePath), detail: res?.error ?? "Auto-caption did not finish." });
      };
      if (mode === "finalcut") {
        const captionStyle = captionStyleFor(active?.captionStyleId, styles);
        const builtInTitleSource = captionStyle ? undefined : finalCutTitleSourceFor(active?.captionStyleId, styles);
        beginAutoCaption(filePath, { destDir, captionChars: chars, captionWords: words, mode: "finalcut", captionStyle, builtInTitleSource }, undefined, onFinish);
        return;
      }
      const burnStyle = burnStyleFor(active?.captionStyleId, styles);
      beginAutoCaption(filePath, {
        destDir,
        captionChars: chars,
        captionWords: words,
        ...(burnStyle.id !== GLOW_CAPTION_STYLE.id ? { burnCaptionStyle: burnStyle } : {}),
      }, undefined, onFinish);
    },
    [folders.clipsDir, active?.clipsDir, chars, words, active?.captionStyleId, styles, setSavedNotice],
  );
  const runAutoCaptionPath = startRun;

  const onAutoCaptionPick = useCallback(() => {
    void window.electronAPI
      ?.pickAutoCaptionVideo?.()
      .then((filePath) => {
        if (filePath) runAutoCaptionPath(filePath);
      });
  }, [runAutoCaptionPath]);

  // "Auto-caption a video for Final Cut…" (Liam, 4 Dec): he already has a project open and wants
  // captions he can import there, not a re-rendered video — writes an .srt only, nothing burned in.
  const onAutoCaptionPickFinalCut = useCallback(() => {
    void window.electronAPI
      ?.pickAutoCaptionVideo?.()
      .then((filePath) => {
        if (filePath) runAutoCaptionPath(filePath, "finalcut");
      });
  }, [runAutoCaptionPath]);

  const onAutoCaptionDrop = useCallback(
    (file: File) => {
      const filePath = window.electronAPI?.pathForFile?.(file);
      if (filePath) runAutoCaptionPath(filePath);
    },
    [runAutoCaptionPath],
  );

  const onFile = useCallback(
    (file: File) => {
      void file
        .text()
        .then((text) => {
          const added = addCaptionStyle(loadCaptionStyles(), { fileName: file.name, text, size: file.size });
          if (!added.ok) {
            setProblem(added.message);
            return;
          }
          setProblem("");
          saveCaptionStyles(added.styles);
          setStyles(added.styles);
          if (campaignId) update(campaignId, { captionStyleId: added.saved.id });
        })
        .catch(() => setProblem("That file could not be read. Choose the exported XML again."));
    },
    [campaignId, update],
  );

  const cards = captionCards(styles);
  const cardLooks: Record<string, CaptionPreviewStyle> = {};
  for (const c of cards) cardLooks[c.id] = captionPreviewStyle(c.id, styles);

  return {
    hasCampaign: !!active,
    campaignName: active?.name ?? "",
    cards,
    cardLooks,
    pickedId: active?.captionStyleId ?? null,
    sample: sampleCaption(transcript, playhead, chars, words),
    chars,
    words,
    problem,
    inputRef,
    onPick: (id) => {
      setProblem("");
      if (active) update(active.id, { captionStyleId: id });
    },
    onYourOwn: () => inputRef.current?.click(),
    onFile,
    onChars: (n) => active && update(active.id, { captionChars: clampChars(n) }),
    onWords: (n) => active && update(active.id, { captionWords: clampWords(n) }),
    autoCaption: run,
    folderChosen: !!active?.clipsDir,
    onAutoCaptionPick,
    onAutoCaptionPickFinalCut,
    onAutoCaptionContinue: () => run.phase === "needsFolder" && startRun(run.filePath, run.mode),
    onAutoCaptionFolder: requestFolderSetup,
    onAutoCaptionShow: () => run.phase === "done" && void window.electronAPI?.showInFolder?.(run.outputPath),
    onAutoCaptionDismiss: dismissAutoCaption,
    onAutoCaptionDrop,
  };
}
