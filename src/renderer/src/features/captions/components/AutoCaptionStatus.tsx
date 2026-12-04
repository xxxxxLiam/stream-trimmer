/**
 * File: AutoCaptionStatus.tsx
 * Path: src/renderer/src/features/captions/components/AutoCaptionStatus.tsx
 * Description: The one row at the top of the Captions panel that shows an "Auto-caption a video" run:
 *   waiting for a folder, running (file name, "Timing words · step 2 of 4", a progress bar), done (the
 *   saved file and Show in Finder) or failed (one plain sentence in error red text). Logic-free.
 */
import Button from "../../../shared/components/Button";
import { AUTO_CAPTION_STEPS, runPercent, stepLine, type AutoCaptionRun } from "../utils/autoCaptionRun";

export type AutoCaptionStatusProps = {
  run: AutoCaptionRun;
  /** The open campaign has its own finished-videos folder. */
  folderChosen: boolean;
  campaignName: string;
  onFolder: () => void;
  onContinue: () => void;
  onShow: () => void;
  onDismiss: () => void;
};

const row = "flex flex-col gap-[8px] rounded-control bg-raised p-[12px]";
const name = "truncate text-body leading-[normal] text-fg";
const sub = "text-meta text-fg-dim";

export default function AutoCaptionStatus(p: AutoCaptionStatusProps) {
  const { run } = p;
  if (run.phase === "idle") return null;

  if (run.phase === "needsFolder") {
    return (
      <div className={row} role="status">
        <span className={name}>{run.fileName}</span>
        {p.folderChosen ? (
          <>
            <span className={sub}>Folder set. Ready to caption this video.</span>
            <Button onClick={p.onContinue}>Caption this video</Button>
          </>
        ) : (
          <>
            <span className={sub}>Choose where {p.campaignName}'s finished videos are saved first, then come back here.</span>
            <Button onClick={p.onFolder}>Choose the folder</Button>
          </>
        )}
        <button type="button" onClick={p.onDismiss} className="self-start text-meta text-fg-dim underline">
          Cancel
        </button>
      </div>
    );
  }

  if (run.phase === "running") {
    const pct = runPercent(run.step);
    return (
      <div role="progressbar" aria-label={`${run.fileName}, ${stepLine(run.step)}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} className={`relative overflow-hidden shadow-row ${row}`}>
        <span className={name}>{run.fileName}</span>
        <span className={sub}>{stepLine(run.step)}</span>
        <ol className="m-[0px] flex list-none flex-wrap gap-x-[12px] gap-y-[2px] p-[0px] text-meta">
          {AUTO_CAPTION_STEPS.map((s, i) => (
            <li key={s} className={i === run.step ? "text-fg" : i < run.step ? "text-fg-dim" : "text-disabled"}>
              {i < run.step ? "✓ " : ""}
              {s}
            </li>
          ))}
        </ol>
        <span className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-hairline" />
        <span className="pointer-events-none absolute bottom-0 left-0 h-[2px] bg-ice" style={{ width: `${pct}%` }} />
      </div>
    );
  }

  if (run.phase === "done") {
    return (
      <div className={row} role="status">
        <span className={sub}>{run.mode === "finalcut" ? "Captions saved — import into Final Cut with File > Import > Captions" : "Captioned video saved"}</span>
        <span className={name}>{run.fileName}</span>
        <div className="flex gap-[8px]">
          <Button onClick={p.onShow}>Show in Finder</Button>
          <Button onClick={p.onDismiss}>Done</Button>
        </div>
      </div>
    );
  }

  return (
    <div className={row}>
      <span className={name}>{run.fileName}</span>
      <p role="alert" className="m-[0px] text-meta text-error">
        {run.message}
      </p>
      <Button onClick={p.onDismiss}>Dismiss</Button>
    </div>
  );
}
