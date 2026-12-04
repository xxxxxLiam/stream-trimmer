/**
 * File: folderSetupRequest.ts
 * Path: src/renderer/src/shared/utils/folderSetupRequest.ts
 * Description: A feature that needs the open campaign's finished-videos folder (Auto-caption a video) asks the
 *   app to open that campaign's settings on the Folder row. A plain listener list, like editorSetupRequest.
 */
type Listener = () => void;
const listeners = new Set<Listener>();

export function requestFolderSetup(): void {
  listeners.forEach((l) => l());
}

export function onFolderSetupRequest(l: Listener): () => void {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

/** `startAt` prefix that opens Settings on a campaign's page with its Folder row focused. */
export const START_AT_FOLDER = "@folder:";
export const folderStartAt = (campaignId: string): string => `${START_AT_FOLDER}${campaignId}`;
export const folderStartCampaign = (startAt: string | null): string | null => (startAt?.startsWith(START_AT_FOLDER) ? startAt.slice(START_AT_FOLDER.length) : null);
