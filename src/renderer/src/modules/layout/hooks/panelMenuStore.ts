/**
 * File: panelMenuStore.ts
 * Path: src/renderer/src/modules/layout/hooks/panelMenuStore.ts
 * Description: Extra rows a panel adds to its group's ··· menu in the panel header (top right), keyed by panel id.
 *   A panel says what it offers and what each row does; the header menu shows them while that panel is in front.
 *   A panel never draws a ··· menu of its own.
 */
import { useEffect, useRef, useSyncExternalStore } from "react";
import { useIsTabActive } from "../../../features/workspace/hooks/WorkspaceContext";
import type { MenuItem } from "../components/PopoverMenu";

export type PanelMenuRow = { key: string; label: string; disabled?: boolean; onSelect: () => void };

const sources = new Map<string, PanelMenuRow[]>();
const listeners = new Set<() => void>();
let version = 0;

export function registerPanelMenu(id: string, rows: PanelMenuRow[] | null) {
  if (rows && rows.length > 0) sources.set(id, rows);
  else sources.delete(id);
  version++;
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

/** The header menu's rows for a panel (none when it adds any). Re-reads when a registration changes. */
export function usePanelMenuFor(id: string | undefined): MenuItem[] {
  useSyncExternalStore(subscribe, () => version, () => 0);
  return id ? (sources.get(id) ?? []).map((r) => ({ key: r.key, label: r.label, disabled: r.disabled, onSelect: r.onSelect })) : [];
}

/** A panel offers rows for the header menu. Only the workspace tab in front owns the menu. */
export function usePanelMenuSource(id: string, rows: PanelMenuRow[]) {
  const latest = useRef(rows);
  latest.current = rows;
  const active = useIsTabActive();
  const shape = rows.map((r) => `${r.key}|${r.label}|${r.disabled ? 1 : 0}`).join(";");
  useEffect(() => {
    if (!active) return;
    registerPanelMenu(
      id,
      latest.current.map((r, i) => ({ ...r, onSelect: () => latest.current[i]?.onSelect() })),
    );
    return () => registerPanelMenu(id, null);
  }, [id, active, shape]);
}
