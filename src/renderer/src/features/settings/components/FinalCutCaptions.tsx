/**
 * File: FinalCutCaptions.tsx
 * Path: src/renderer/src/features/settings/components/FinalCutCaptions.tsx
 * Description: The "Captions" row under Timeline on a campaign's Final Cut page. A switch (off by default).
 *   When on: a caption style list that works like "Your look" (a drop zone with no saved style, else the
 *   saved styles with this campaign's ticked and "Upload a new caption style…"), one "Found:" line, the
 *   steps for making the file, "Characters" and "Words" steppers, and chips for an example line run through
 *   the real splitter. A bad file is one sentence in error red text. Logic-free.
 */
import { useState } from "react";
import { SwitchRow } from "../../../shared/components/DrawerRows";
import { CAPTION_CHARS, CAPTION_WORDS } from "../../../shared/utils/captionStyles";

export type FinalCutCaptionsProps = {
  on: boolean;
  saved: { id: string; name: string }[];
  currentId: string | null;
  found: string;
  problem: string;
  chars: number;
  words: number;
  /** The example line as captions, with the current numbers. */
  chips: string[];
  open: boolean;
  guide: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onToggle: () => void;
  onToggleOpen: () => void;
  onToggleGuide: () => void;
  onChoose: () => void;
  onFile: (file: File) => void;
  onPick: (id: string | null) => void;
  onChars: (n: number) => void;
  onWords: (n: number) => void;
};

const STEPS = [
  "In Final Cut, make a project with one clip. Put one caption on it, styled the way you want.",
  "Choose File, then Export XML, and save it.",
  "Drop the saved file here, or click Choose file.",
];

const pill = "h-target rounded-[22px] border border-ice px-[16px] text-body leading-[normal] text-fg hover:bg-hover";
const stepBtn = "h-target w-target rounded-control bg-raised text-body leading-[normal] text-fg hover:bg-hover aria-disabled:cursor-not-allowed aria-disabled:text-disabled";

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-1 flex-col gap-[4px]">
      <span className="text-meta text-fg-dim">{label}</span>
      <div className="flex h-target items-center rounded-control border border-hairlineStrong bg-panel">
        <button type="button" aria-label={`Fewer ${label.toLowerCase()}`} aria-disabled={value <= min || undefined} onClick={() => value > min && onChange(value - 1)} className={`${stepBtn}`}>
          −
        </button>
        <span role="status" aria-label={`${label} per caption`} className="flex-1 text-center text-body leading-[normal] text-fg">{value}</span>
        <button type="button" aria-label={`More ${label.toLowerCase()}`} aria-disabled={value >= max || undefined} onClick={() => value < max && onChange(value + 1)} className={`${stepBtn}`}>
          +
        </button>
      </div>
    </div>
  );
}

export default function FinalCutCaptions(p: FinalCutCaptionsProps) {
  const [over, setOver] = useState(false);
  const current = p.saved.find((s) => s.id === p.currentId);
  const dropProps = {
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault();
      setOver(true);
    },
    onDragLeave: () => setOver(false),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      setOver(false);
      const f = e.dataTransfer.files[0];
      if (f) p.onFile(f);
    },
  };
  return (
    <div className="flex flex-col gap-[8px]">
      <SwitchRow label="Captions" on={p.on} onFlip={p.onToggle} />
      {p.on && (
        <>
          <input
            ref={p.inputRef}
            type="file"
            accept=".fcpxml,.xml,.txt,.rtf"
            className="sr-only"
            tabIndex={-1}
            aria-label="Final Cut caption export file"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) p.onFile(f);
              e.target.value = "";
            }}
          />
          <div className="flex items-center justify-between gap-[8px]">
            <span className="text-meta text-fg-dim">Caption style</span>
            <button type="button" aria-expanded={p.guide} onClick={p.onToggleGuide} className="h-target bg-transparent text-meta text-fg-dim underline underline-offset-[3px]">
              How to make this file
            </button>
          </div>
          {p.guide && (
            <ol className="m-[0px] flex list-none flex-col gap-[8px] p-[0px]" aria-label="How to make your caption style file">
              {STEPS.map((t, i) => (
                <li key={t} className="flex gap-[8px] text-meta text-fg-dim">
                  <span className="w-[16px] shrink-0 text-fg">{i + 1}</span>
                  <span>{t}</span>
                </li>
              ))}
            </ol>
          )}
          {p.saved.length === 0 ? (
            <div
              {...dropProps}
              className={`flex min-h-[88px] flex-col items-center justify-center gap-[8px] rounded-control border border-dashed p-[12px] text-center ${over ? "border-ice bg-ice-tint-08" : "border-hairlineStrong bg-panel"}`}
            >
              <span className="text-body leading-[normal] text-fg">Drop your Final Cut export, or choose a file</span>
              <button type="button" className={pill} onClick={p.onChoose}>
                Choose file
              </button>
            </div>
          ) : (
            <div {...dropProps} className={`flex flex-col gap-[4px] rounded-control ${over ? "bg-ice-tint-08" : ""}`}>
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={p.open}
                onClick={p.onToggleOpen}
                className="flex h-target items-center gap-[8px] rounded-control border border-hairlineStrong bg-panel px-[12px] text-left text-body leading-[normal] text-fg"
              >
                <span className="flex-1 truncate">{current ? current.name : "No caption style"}</span>
                <span aria-hidden="true" className="text-fg-dim">▾</span>
              </button>
              {p.open && (
                <ul role="listbox" aria-label="Saved caption styles" className="m-[0px] flex list-none flex-col rounded-control border border-hairlineStrong bg-panel p-[4px]">
                  {p.saved.map((s) => (
                    <li key={s.id}>
                      <button type="button" role="option" aria-selected={s.id === p.currentId} onClick={() => p.onPick(s.id)} className="flex h-target w-full items-center gap-[8px] rounded-control px-[8px] text-left text-body leading-[normal] text-fg hover:bg-hover">
                        <span className="w-[14px] text-ice">{s.id === p.currentId ? "✓" : ""}</span>
                        <span className="truncate">{s.name}</span>
                      </button>
                    </li>
                  ))}
                  <li>
                    <button type="button" role="option" aria-selected={p.currentId === null} onClick={() => p.onPick(null)} className="flex h-target w-full items-center gap-[8px] rounded-control px-[8px] text-left text-body leading-[normal] text-fg hover:bg-hover">
                      <span className="w-[14px] text-ice">{p.currentId === null ? "✓" : ""}</span>
                      No caption style
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={p.onChoose} className="flex h-target w-full items-center rounded-control px-[8px] text-left text-body leading-[normal] text-fg hover:bg-hover">
                      <span className="w-[22px]" />
                      Upload a new caption style…
                    </button>
                  </li>
                </ul>
              )}
            </div>
          )}
          {p.found && !p.problem && <p className="m-[0px] text-meta text-fg-dim">Found: {p.found}</p>}
          {p.problem && (
            <p role="alert" className="m-[0px] text-meta text-error">
              {p.problem}
            </p>
          )}
          <div className="flex gap-[8px]">
            <Stepper label="Characters" value={p.chars} min={CAPTION_CHARS.min} max={CAPTION_CHARS.max} onChange={p.onChars} />
            <Stepper label="Words" value={p.words} min={CAPTION_WORDS.min} max={CAPTION_WORDS.max} onChange={p.onWords} />
          </div>
          <ul aria-label="Example captions" className="m-[0px] flex list-none flex-wrap gap-[4px] p-[0px]">
            {p.chips.map((c, i) => (
              <li key={`${i}-${c}`} className="rounded-chip border border-hairlineStrong bg-raised px-[8px] py-[4px] text-meta leading-[normal] text-fg">
                {c}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
