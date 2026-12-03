import { Channel } from '@tauri-apps/api/core';
import { invokeNative } from './nativeCommand';
import type { TokenStatus } from '@shared/models';
import {
  artworkDownloadProgressSchema,
  artworkEyeImportSchema,
  artworkImportPreviewSchema,
  artworkImportResultSchema,
  streamHelperGallerySchema,
  type ArtworkDownloadProgress
} from '@shared/artworkImport';
import { decodeResponse } from './responseDecoder';

type TauriWindow = Window & {
  __TAURI_INTERNALS__?: unknown;
};

export function isTauriRuntime(): boolean {
  return Boolean((window as TauriWindow).__TAURI_INTERNALS__);
}

export async function getDesktopApiPort(): Promise<number | undefined> {
  if (isTauriRuntime()) {
    return invokeNative<number>('get_api_port');
  }
  return undefined;
}

export function openNativeExternalUrl(url: string): Promise<void> {
  return invokeNative<void>('open_external_url', { url });
}

export function getNativeTokenStatus(): Promise<TokenStatus> {
  return invokeNative<TokenStatus>('get_token_status');
}

export function setNativeStartggToken(token: string, sessionOnly: boolean): Promise<TokenStatus> {
  return invokeNative<TokenStatus>(sessionOnly ? 'set_session_startgg_token' : 'set_startgg_token', { token });
}

export function clearNativeStartggToken(): Promise<TokenStatus> {
  return invokeNative<TokenStatus>('clear_startgg_token');
}

export type MediaDirectoryKind =
  'assets' | 'game-assets' | 'players' | 'player_headshots' | 'sponsors' | 'tourney-logos';

export async function openNativeMediaDirectory(kind: MediaDirectoryKind, subpath?: string): Promise<void> {
  if (!isTauriRuntime()) return;
  await invokeNative<void>('open_media_directory', { kind, subpath });
}

export const streamHelperAssetsRelease = 'https://github.com/joaorb64/StreamHelperAssets/releases/tag/f6d1fc9d';

type ArtworkImportPicker = {
  game: string;
  folderTitle: string;
  browse: boolean;
};

export async function browseStreamHelperAssets(game: string, videogameId?: string) {
  const value = await invokeNative<unknown>('browse_streamhelper_assets', { game, videogameId });
  return decodeResponse(value, streamHelperGallerySchema, 'StreamHelperAssets', { area: 'assets' });
}

export function previewStreamHelperImage(game: string, imageId: number, videogameId?: string) {
  return invokeNative<ArrayBuffer>('preview_streamhelper_image', { game, imageId, videogameId });
}

export async function downloadStreamHelperAssets(
  request: { game: string; videogameId?: string; folder: string },
  onProgress: (progress: ArtworkDownloadProgress) => void
) {
  const progress = new Channel<unknown>();
  progress.onmessage = (value) => {
    const parsed = artworkDownloadProgressSchema.safeParse(value);
    if (parsed.success) onProgress(parsed.data);
  };
  try {
    const value = await invokeNative<unknown>('download_streamhelper_assets', { request, progress });
    return decodeResponse(value, artworkImportResultSchema, 'StreamHelperAssets', { area: 'assets' });
  } finally {
    progress.onmessage = () => {};
  }
}

export async function importStreamHelperEyePositions(request: { game: string; videogameId?: string; folder: string }) {
  const value = await invokeNative<unknown>('import_streamhelper_eye_positions', { request });
  return decodeResponse(value, artworkEyeImportSchema, 'StreamHelperAssets', { area: 'assets' });
}

export function cancelStreamHelperDownload() {
  return invokeNative<void>('cancel_streamhelper_download');
}

export async function previewStreamHelperArtwork(picker: ArtworkImportPicker) {
  const value = await invokeNative<unknown>('preview_streamhelper_import', { picker });
  return decodeResponse(value, artworkImportPreviewSchema.nullable(), 'StreamHelperAssets', { area: 'assets' });
}

export async function importStreamHelperArtwork(id: number, renders: boolean, portraits: boolean) {
  const value = await invokeNative<unknown>('import_streamhelper_artwork', { id, renders, portraits });
  return decodeResponse(value, artworkImportResultSchema, 'StreamHelperAssets', { area: 'assets' });
}

export type ModerationAllowlistStatus = {
  entryCount: number;
};

export function getNativeModerationAllowlist(): Promise<string> {
  return invokeNative<string>('get_moderation_allowlist');
}

export function saveNativeModerationAllowlist(contents: string): Promise<ModerationAllowlistStatus> {
  return invokeNative<ModerationAllowlistStatus>('save_moderation_allowlist', { contents });
}

export function reloadNativeModerationAllowlist(): Promise<ModerationAllowlistStatus> {
  return invokeNative<ModerationAllowlistStatus>('reload_moderation_allowlist');
}

export type LocalHandoffUrl =
  | 'team-battle'
  | 'multistream'
  | 'score'
  | 'versus'
  | 'stats-player-1'
  | 'stats-player-2'
  | 'winner'
  | 'champion'
  | 'top-eight-matchups'
  | 'commentators'
  | 'bracket'
  | 'queue-ticker';

const overlayPaths: Record<LocalHandoffUrl, string> = {
  'team-battle': '/overlay/team-battle',
  multistream: '/overlay/multistream',
  score: '/overlay/active/main',
  versus: '/overlay/active/versus',
  'stats-player-1': '/overlay/active/stats?player=1',
  'stats-player-2': '/overlay/active/stats?player=2',
  winner: '/overlay/active/winner',
  champion: '/overlay/active/champion',
  'top-eight-matchups': '/overlay/active/top-eight-matchups',
  commentators: '/overlay/commentators',
  bracket: '/overlay/active/bracket',
  'queue-ticker': '/overlay/queue-ticker'
};

export function localOverlayUrl(apiBase: string, kind: LocalHandoffUrl): string {
  const base = new URL(apiBase);
  const port = Number(base.port);
  if (
    base.protocol !== 'http:' ||
    base.hostname !== '127.0.0.1' ||
    !Number.isSafeInteger(port) ||
    port < 1 ||
    port > 65_535
  ) {
    throw new Error('JABS cannot copy an OBS URL with an invalid local API address.');
  }
  return new URL(overlayPaths[kind], base).toString();
}

export async function copyOverlayUrl(apiBase: string, kind: LocalHandoffUrl): Promise<void> {
  await copyTextToClipboard(localOverlayUrl(apiBase, kind));
}

async function copyTextToClipboard(value: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return;
    } catch {
      // Some Linux WebKit permission configurations expose the API but deny the write.
    }
  }

  const field = document.createElement('textarea');
  field.value = value;
  field.setAttribute('readonly', '');
  field.style.position = 'fixed';
  field.style.opacity = '0';
  document.body.append(field);
  field.select();
  const copied = document.execCommand('copy');
  field.remove();
  if (!copied) throw new Error('JABS could not copy the OBS URL.');
}
