/**
 * File: symbolsWindowOptions.ts
 * Path: src/main/modules/windows/symbolsWindowOptions.ts
 * Description: What the Symbols and phrases window looks like and how it closes. Pure (no electron
 *   import) so it can be tested.
 */

export const SYMBOLS_WIDTH = 396;
export const SYMBOLS_HEIGHT = 520;
/** The renderer shows the symbols content when it is loaded with this query. */
export const SYMBOLS_QUERY = "window=symbols";

/** Frameless, small, and always above other apps (TikTok, the editor) while a caption is written. */
export function symbolsWindowOptions() {
  return {
    width: SYMBOLS_WIDTH,
    height: SYMBOLS_HEIGHT,
    minWidth: SYMBOLS_WIDTH,
    maxWidth: SYMBOLS_WIDTH,
    frame: false,
    resizable: true,
    maximizable: false,
    fullscreenable: false,
    minimizable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    show: false,
    backgroundColor: "#0A0D0F",
  };
}

/** The small floating icon the window shrinks to, so it can sit over Final Cut without taking the screen. */
export const SYMBOLS_CHIP = 52;

/** Size and limits for the open window (at its remembered height) or the icon. 0 on a maximum means no limit. */
export function symbolsBounds(collapsed: boolean, expandedHeight: number) {
  return collapsed
    ? { width: SYMBOLS_CHIP, height: SYMBOLS_CHIP, minWidth: SYMBOLS_CHIP, minHeight: SYMBOLS_CHIP, maxWidth: SYMBOLS_CHIP, maxHeight: SYMBOLS_CHIP }
    : { width: SYMBOLS_WIDTH, height: Math.max(expandedHeight, SYMBOLS_CHIP), minWidth: SYMBOLS_WIDTH, minHeight: 0, maxWidth: SYMBOLS_WIDTH, maxHeight: 0 };
}

/** Esc closes the window; nothing else does. */
export function closesSymbols(input: { type: string; key: string }): boolean {
  return input.type === "keyDown" && input.key === "Escape";
}

export function symbolsUrl(base: string): string {
  return `${base.replace(/\/$/, "")}/?${SYMBOLS_QUERY}`;
}
