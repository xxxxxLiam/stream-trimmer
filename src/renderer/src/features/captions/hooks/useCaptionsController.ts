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
import { addCaptionStyle, captionCards, clampChars, clampWords, loadCaptionStyles, saveCaptionStyles, type SavedCaptionStyle } from "../../../shared/utils/captionStyles";
import { sampleCaption } from "../utils/captionSample";
import type { CaptionsTabProps } from "../components/CaptionsTab";

export function useCaptionsController(): CaptionsTabProps {
  const { active, update } = useCampaign();
  const { transcript } = useClipperContext();
  const { playhead } = usePanelHost();
  const [styles, setStyles] = useState<SavedCaptionStyle[]>(() => loadCaptionStyles());
  const [problem, setProblem] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const campaignId = active?.id;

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

  const chars = clampChars(active?.captionChars);
  const words = clampWords(active?.captionWords);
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
  };
}
