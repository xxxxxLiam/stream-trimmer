/**
 * File: useCaptionsController.ts
 * Path: src/renderer/src/features/captions/hooks/useCaptionsController.ts
 * Description: The Captions tab's state for the open campaign: the cards (Glow Caption plus uploaded styles), the
 *   picked look, the Letters and Words limits, and reading an exported Final Cut title from a chosen or dropped
 *   file. The sample words come from the open video's transcript at the playhead.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useCampaign } from "../../campaigns/hooks/CampaignContext";
import { useClipperContext } from "../../../modules/clipper/hooks/ClipperContext";
import { usePanelHost } from "../../../modules/layout/hooks/PanelHostContext";
import { addCaptionStyle, burnStyleFor, captionCards, clampChars, clampWords, loadCaptionStyles, saveCaptionStyles, type SavedCaptionStyle } from "../../../shared/utils/captionStyles";
import { GLOW_CAPTION_STYLE } from "../../../../../common/utils/burnCaptionStyle";
import { sampleCaption } from "../utils/captionSample";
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
  const [autoCaptionBusy, setAutoCaptionBusy] = useState(false);
  const [autoCaptionStatus, setAutoCaptionStatus] = useState("");
  const chars = clampChars(active?.captionChars);
  const words = clampWords(active?.captionWords);

  useEffect(() => {
    if (!autoCaptionBusy) return;
    return window.electronAPI?.onAutoCaptionProgress?.((payload) => setAutoCaptionStatus(payload.label));
  }, [autoCaptionBusy]);

  const runAutoCaptionPath = useCallback(
    (filePath: string) => {
      const destDir = folders.clipsDir;
      if (!destDir) {
        setProblem("No campaign is open to save this into.");
        return;
      }
      setProblem("");
      setAutoCaptionBusy(true);
      setAutoCaptionStatus("Starting…");
      const burnStyle = burnStyleFor(active?.captionStyleId, styles);
      void window.electronAPI
        ?.runAutoCaption?.({
          filePath,
          destDir,
          captionChars: chars,
          captionWords: words,
          ...(burnStyle.id !== GLOW_CAPTION_STYLE.id ? { burnCaptionStyle: burnStyle } : {}),
        })
        .then((res) => {
          // A toast (not just the in-tab `problem` line) so the result is visible even if the
          // person has switched away from the Captions tab while whisper-cli and ffmpeg ran —
          // Liam's own report ("I don't even know if it's done") was exactly this gap.
          if (res?.ok) {
            setProblem("");
            setSavedNotice({ kind: "auto-caption", path: res.outputPath, label: baseName(res.outputPath) });
          } else {
            const message = res?.error ?? "Auto-caption did not finish.";
            setProblem(message);
            setSavedNotice({ kind: "auto-caption-failed", path: "", label: baseName(filePath), detail: message });
          }
        })
        .catch(() => {
          setProblem("Auto-caption did not finish.");
          setSavedNotice({ kind: "auto-caption-failed", path: "", label: baseName(filePath), detail: "Auto-caption did not finish." });
        })
        .finally(() => {
          setAutoCaptionBusy(false);
          setAutoCaptionStatus("");
        });
    },
    [folders.clipsDir, chars, words, active?.captionStyleId, styles, setSavedNotice],
  );

  const onAutoCaptionPick = useCallback(() => {
    void window.electronAPI
      ?.pickAutoCaptionVideo?.()
      .then((filePath) => {
        if (filePath) runAutoCaptionPath(filePath);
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

  return {
    hasCampaign: !!active,
    campaignName: active?.name ?? "",
    cards: captionCards(styles),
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
    autoCaptionBusy,
    autoCaptionStatus,
    onAutoCaptionPick,
    onAutoCaptionDrop,
  };
}
