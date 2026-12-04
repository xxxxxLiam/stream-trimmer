/**
 * File: CaptionsTab.tsx
 * Path: src/renderer/src/features/captions/components/CaptionsTab.tsx
 * Description: The Captions tab, second in the right panel (canvas 03.8.4). Style cards two across, drawn on
 *   real words from the open video: Glow Caption, any style the user uploaded, and "+ Your own" (an exported Final
 *   Cut title). One tap picks the look for the campaign. Under them Letters and Words steppers, and one note. A bad
 *   file is one sentence in error red text. Arrow keys move across the cards. Logic-free.
 */
import { useRef, useState } from "react";
import AutoCaptionStatus from "./AutoCaptionStatus";
import type { AutoCaptionRun } from "../utils/autoCaptionRun";
import { CAPTION_CHARS, CAPTION_WORDS, type CaptionCard } from "../../../shared/utils/captionStyles";
import { backgroundCss, type CaptionPreviewStyle } from "../utils/captionPreviewStyle";

export type CaptionsTabProps = {
  /** False when no campaign is open: the tab then says so and shows nothing to change. */
  hasCampaign: boolean;
  campaignName: string;
  cards: CaptionCard[];
  /** Each card's own real look (font/colour/glow/background), by card id — see captionPreviewStyle.ts. */
  cardLooks: Record<string, CaptionPreviewStyle>;
  pickedId: string | null;
  /** The words each card is drawn on. */
  sample: string;
  chars: number;
  words: number;
  problem: string;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onPick: (id: string) => void;
  onYourOwn: () => void;
  onFile: (file: File) => void;
  onChars: (n: number) => void;
  onWords: (n: number) => void;
  /** The Auto-caption run: waiting for a folder, running, done or failed. */
  autoCaption: AutoCaptionRun;
  /** The open campaign has chosen its finished-videos folder. */
  folderChosen: boolean;
  onAutoCaptionPick: () => void;
  /** "Auto-caption a video for Final Cut…": .srt only, no re-rendered video. */
  onAutoCaptionPickFinalCut: () => void;
  onAutoCaptionContinue: () => void;
  onAutoCaptionFolder: () => void;
  onAutoCaptionShow: () => void;
  onAutoCaptionDismiss: () => void;
  /** A dropped MP4/MOV file, already resolved to its real filesystem path. */
  onAutoCaptionDrop: (file: File) => void;
};

const stepBtn = "h-target w-target rounded-control bg-raised text-body leading-[normal] text-fg hover:bg-hover aria-disabled:cursor-not-allowed aria-disabled:text-disabled";

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-1 flex-col gap-[4px]">
      <span className="text-meta text-fg-dim">{label}</span>
      <div className="flex h-target items-center rounded-control border border-hairlineStrong bg-panel">
        <button type="button" aria-label={`Fewer ${label.toLowerCase()}`} aria-disabled={value <= min || undefined} onClick={() => value > min && onChange(value - 1)} className={stepBtn}>
          −
        </button>
        <span role="status" aria-label={`${label} per caption`} className="flex-1 text-center text-body leading-[normal] [font-variant-numeric:tabular-nums]">{value}</span>
        <button type="button" aria-label={`More ${label.toLowerCase()}`} aria-disabled={value >= max || undefined} onClick={() => value < max && onChange(value + 1)} className={stepBtn}>
          +
        </button>
      </div>
    </div>
  );
}

const card = "flex h-[88px] min-w-[0px] flex-col items-center justify-center gap-[4px] rounded-control border bg-raised px-[8px] text-center hover:bg-hover";

const AUTO_CAPTION_EXTENSIONS = new Set([".mp4", ".mov"]);
function isAutoCaptionFile(file: File): boolean {
  const dot = file.name.lastIndexOf(".");
  return dot >= 0 && AUTO_CAPTION_EXTENSIONS.has(file.name.slice(dot).toLowerCase());
}

export default function CaptionsTab(p: CaptionsTabProps) {
  const grid = useRef<HTMLDivElement | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const busy = p.autoCaption.phase === "running";
  if (!p.hasCampaign) {
    return <p className="m-[0px] p-[16px] text-body text-fg-dim">Open a campaign to choose how its captions look.</p>;
  }
  // Left and right (and up and down) move the keyboard across the cards; Enter or Space picks the one in focus.
  const onKeyDown = (e: React.KeyboardEvent) => {
    const keys: Record<string, number> = { ArrowRight: 1, ArrowDown: 2, ArrowLeft: -1, ArrowUp: -2 };
    const by = keys[e.key];
    if (!by) return;
    const all = [...(grid.current?.querySelectorAll<HTMLElement>("button") ?? [])];
    const at = all.indexOf(document.activeElement as HTMLElement);
    const to = all[at + by];
    if (at < 0 || !to) return;
    e.preventDefault();
    to.focus();
  };
  return (
    <div
      className="flex flex-col gap-[16px] p-[12px]"
      onDragOver={(e) => {
        if (busy) return;
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        if (busy) return;
        const file = [...e.dataTransfer.files].find(isAutoCaptionFile);
        if (file) p.onAutoCaptionDrop(file);
      }}
    >
      {dragOver ? (
        <span role="status" className="text-meta text-fg-dim">
          Drop the video to auto-caption it
        </span>
      ) : null}
      <AutoCaptionStatus
        run={p.autoCaption}
        folderChosen={p.folderChosen}
        campaignName={p.campaignName}
        onFolder={p.onAutoCaptionFolder}
        onContinue={p.onAutoCaptionContinue}
        onShow={p.onAutoCaptionShow}
        onDismiss={p.onAutoCaptionDismiss}
      />
      <input
        ref={p.inputRef}
        type="file"
        accept=".fcpxml,.xml,.txt,.rtf,.moti"
        className="sr-only"
        tabIndex={-1}
        aria-label="Final Cut caption export or Motion template file"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) p.onFile(f);
          e.target.value = "";
        }}
      />
      <div ref={grid} role="radiogroup" aria-label="Caption style" onKeyDown={onKeyDown} className="grid grid-cols-2 gap-[8px]">
        {p.cards.map((c) => {
          const on = c.id === p.pickedId;
          const look = p.cardLooks[c.id] ?? {};
          return (
            <button key={c.id} type="button" role="radio" aria-checked={on} onClick={() => p.onPick(c.id)} className={`${card} ${on ? "border-ice" : "border-hairlineStrong"}`}>
              <span
                className="max-w-full break-words rounded-chip font-caption text-[16px] leading-[normal]"
                style={{
                  color: look.color ?? "var(--c-fg)",
                  fontFamily: look.fontFamily,
                  textTransform: look.allCaps ? "uppercase" : undefined,
                  textShadow: look.textShadow,
                  ...(look.background ? { padding: "2px 8px", ...backgroundCss(look.background) } : {}),
                }}
              >
                {p.sample}
              </span>
              <span className="text-meta text-fg-dim">{c.name}</span>
            </button>
          );
        })}
        <button type="button" onClick={p.onYourOwn} className={`${card} border-dashed border-hairlineStrong`}>
          <span className="text-body leading-[normal] text-fg">+ Your own</span>
          <span className="text-meta text-fg-dim">From Final Cut or Motion</span>
        </button>
      </div>
      {p.problem && (
        <p role="alert" className="m-[0px] text-meta text-error">
          {p.problem}
        </p>
      )}
      <div className="flex gap-[8px]">
        <Stepper label="Letters" value={p.chars} min={CAPTION_CHARS.min} max={CAPTION_CHARS.max} onChange={p.onChars} />
        <Stepper label="Words" value={p.words} min={CAPTION_WORDS.min} max={CAPTION_WORDS.max} onChange={p.onWords} />
      </div>
      <p className="m-[0px] text-meta text-fg-dim">
        Three words, a 4th and 5th only while they fit the letters. Used in the finished video and in Final Cut, for {p.campaignName}.
      </p>
    </div>
  );
}
