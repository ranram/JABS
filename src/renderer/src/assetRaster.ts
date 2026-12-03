import { characterEyePositionSchema, type CharacterEyePosition } from '@shared/characterAssets';
import { blobDataUrl } from './blobDataUrl';
import { prepareImage } from './imagePreparation';
import { LocalApiError } from './localApiTransport';
import { RequestTrace, httpFailureReason, requestFailureReason } from './requestDiagnostics';
import { trimTransparentPadding } from './trimTransparentPadding';

export type RasterAsset = { url: string; eyePosition?: CharacterEyePosition };

export async function loadRaster(apiBase: string, path: string, trimPadding: boolean): Promise<RasterAsset> {
  const trace = new RequestTrace(path);
  let response: Response;
  try {
    response = await fetch(`${apiBase}${path}`);
  } catch (error) {
    trace.record('image-failed', requestFailureReason(error));
    throw error;
  }
  if (!response.ok) {
    trace.record('image-failed', httpFailureReason(response.status), response.status);
    throw new LocalApiError(`Local image request failed (${response.status}).`, response.status);
  }
  const contentType = response.headers.get('content-type')?.split(';', 1)[0];
  if (!contentType || !['image/png', 'image/jpeg', 'image/webp'].includes(contentType)) {
    trace.record('image-failed', 'invalid-response', response.status);
    throw new Error('The local image response had an invalid content type.');
  }
  const coordinates = response.headers.get('x-jabs-eye-position')?.split(',');
  const eyePosition = coordinates?.length === 2
    ? characterEyePositionSchema.safeParse({ x: Number(coordinates[0]), y: Number(coordinates[1]) }).data
    : undefined;
  const shouldTrim = trimPadding && !eyePosition;
  const blob = await response.blob();
  const header = shouldTrim && contentType === 'image/jpeg' ? new Uint8Array(await blob.slice(0, 3).arrayBuffer()) : undefined;
  const opaque = header?.[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
  const url = await prepareImage(async () => {
    const source = await blobDataUrl(blob);
    return shouldTrim && !opaque ? trimTransparentPadding(source) : source;
  });
  return { url, eyePosition };
}
