/**
 * File: useFinalCutCaptions.ts
 * Path: src/renderer/src/features/settings/hooks/useFinalCutCaptions.ts
 * Description: The "Captions" row's state and actions for one campaign. The switch, the caption style
 *   (read from a chosen or dropped Final Cut export), and the characters and words limits are kept on the
 *   campaign. A refused file becomes one plain sentence.
 */
import { useCallback, useRef, useState } from "react";
import type { Campaign } from "../../../shared/utils/campaigns";
import { addCaptionStyle, clampChars, clampWords, exampleChips, loadCaptionStyles, saveCaptionStyles, type SavedCaptionStyle } from "../../../shared/utils/captionStyles";
import type { FinalCutCaptionsProps } from "../components/FinalCutCaptions";

type Campaigns = { update: (id: string, patch: Partial<Omit<Campaign, "id" | "usedRanges">>) => void };

export function useFinalCutCaptions(campaign: Campaign | undefined, store: Campaigns): FinalCutCaptionsProps | undefined {
  const [styles, setStyles] = useState<SavedCaptionStyle[]>(() => loadCaptionStyles());
  const [problem, setProblem] = useState("");
  const [open, setOpen] = useState(false);
  const [guide, setGuide] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const campaignId = campaign?.id;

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
          if (campaignId) store.update(campaignId, { captionStyleId: added.saved.id });
          setOpen(false);
        })
        .catch(() => setProblem("That file could not be read. Choose the exported XML again."));
    },
    [campaignId, store],
  );

  if (!campaign) return undefined;
  const current = styles.find((s) => s.id === campaign.captionStyleId);
  const chars = clampChars(campaign.captionChars);
  const words = clampWords(campaign.captionWords);

  return {
    on: campaign.captionsOn === true,
    saved: styles.map((s) => ({ id: s.id, name: s.name })),
    currentId: current?.id ?? null,
    found: current ? current.style.found.join(", ") : "",
    problem,
    chars,
    words,
    chips: exampleChips(chars, words),
    open,
    guide,
    inputRef,
    onToggle: () => store.update(campaign.id, { captionsOn: campaign.captionsOn === true ? undefined : true }),
    onToggleOpen: () => setOpen((v) => !v),
    onToggleGuide: () => setGuide((v) => !v),
    onChoose: () => inputRef.current?.click(),
    onFile,
    onPick: (id) => {
      setProblem("");
      store.update(campaign.id, { captionStyleId: id ?? undefined });
      setOpen(false);
    },
    onChars: (n) => store.update(campaign.id, { captionChars: clampChars(n) }),
    onWords: (n) => store.update(campaign.id, { captionWords: clampWords(n) }),
  };
}
