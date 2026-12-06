/**
 * File: SettingsAutoEdit.tsx
 * Path: src/renderer/src/features/settings/components/SettingsAutoEdit.tsx
 * Description: The Auto-edit page behind the Auto-edit row in a campaign's settings (canvas 03.8.2): Cut pauses
 *   (Off, Natural, Tight), Captions, a one-line look summary, Zooms and Vertical 9:16. Everything is off until it
 *   is turned on, and belongs to this campaign. Logic-free.
 */
import { ChevronRight } from "react-bootstrap-icons";
import { DrawerHeader, SwitchRow, drawerBody } from "../../../shared/components/DrawerRows";
import type { PauseSetting } from "../../../shared/utils/pauseCuts";

export type SettingsAutoEditProps = {
  campaignName: string;
  /** The master switch: off hides everything below and turns Auto-edit off completely for this campaign. */
  enabled?: boolean;
  onEnabled?: () => void;
  pause: PauseSetting;
  captions: boolean;
  zooms: boolean;
  vertical: boolean;
  /** "Glow Caption · 16 letters · 3 words". */
  look: string;
  /** Pressing the look line goes to the Captions tab; without it the line is plain text. */
  onOpenLook?: () => void;
  onPause: (p: PauseSetting) => void;
  onCaptions: () => void;
  onZooms: () => void;
  onVertical: () => void;
  onBack: () => void;
  onClose: () => void;
};

const PAUSES: { id: PauseSetting; label: string }[] = [
  { id: "off", label: "Off" },
  { id: "natural", label: "Natural" },
  { id: "tight", label: "Tight" },
];

export default function SettingsAutoEdit(p: SettingsAutoEditProps) {
  return (
    <>
      <DrawerHeader closeName="Settings" title="Auto-edit" back={p.campaignName} onBack={p.onBack} onClose={p.onClose} />
      <div className={drawerBody}>
        {p.onEnabled ? (
          <div className="border-b border-hairline">
            <SwitchRow label="Auto-edit" hint={p.enabled === false ? "Off: your clips are sent as they are, with no cuts, captions or zooms" : "Turn off to send clips untouched"} on={p.enabled !== false} onFlip={p.onEnabled} />
          </div>
        ) : null}
        {p.enabled === false ? null : (
          <>
        <div className="flex flex-col gap-[8px] border-b border-hairline py-[12px]">
          <span id="autoedit-pauses-label" className="text-body leading-[normal]">Cut pauses</span>
          <div role="radiogroup" aria-labelledby="autoedit-pauses-label" className="flex gap-[8px]">
            {PAUSES.map((o) => {
              const on = (p.pause ?? "off") === o.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => p.onPause(o.id)}
                  className={`h-target flex-1 rounded-control px-[8px] text-body leading-[normal] ${on ? "bg-ice text-bg" : "border border-hairlineStrong bg-raised text-fg hover:bg-hover"}`}
                >
                  {o.label}
                </button>
              );
            })}
          </div>
        </div>
        <div className="border-b border-hairline">
          <SwitchRow label="Captions" hint="Words timed to the speech, in your look" on={p.captions} onFlip={p.onCaptions} />
        </div>
        {p.onOpenLook ? (
          <button type="button" aria-label={`Look: ${p.look}. Opens the Captions tab`} onClick={p.onOpenLook} className="flex min-h-target items-center gap-[8px] border-b border-hairline bg-transparent py-[8px] text-left text-body leading-[normal] text-fg">
            <span className="flex flex-1 flex-col gap-[2px]">
              Look
              <span className="text-meta text-fg-dim">{p.look}</span>
            </span>
            <ChevronRight width={16} height={16} className="shrink-0 text-fg-dim" aria-hidden="true" focusable="false" />
          </button>
        ) : (
          <div className="flex min-h-target flex-col justify-center gap-[2px] border-b border-hairline py-[8px] text-body leading-[normal]">
            Look
            <span className="text-meta text-fg-dim">{p.look}</span>
          </div>
        )}
        <div className="border-b border-hairline">
          <SwitchRow label="Zooms" hint="A punch-in at the start of a sentence" on={p.zooms} onFlip={p.onZooms} />
        </div>
        <SwitchRow label="Vertical 9:16" hint="Follows the speaker" on={p.vertical} onFlip={p.onVertical} />
          </>
        )}
      </div>
    </>
  );
}
