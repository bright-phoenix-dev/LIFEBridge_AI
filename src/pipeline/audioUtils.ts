import { MAX_AUDIO_BASE64_LENGTH, type RecordedAudio } from '../schemas/incidentInput.js';

type SupportedAudioMime = RecordedAudio['mimeType'];

const MIME_CANDIDATES: SupportedAudioMime[] = ['audio/webm', 'audio/mp4', 'audio/ogg'];

/** Picks the best supported MediaRecorder MIME type for the current browser. */
export function pickAudioMimeType(): SupportedAudioMime {
  if (typeof MediaRecorder === 'undefined') return 'audio/webm';
  for (const mime of MIME_CANDIDATES) {
    if (
      typeof MediaRecorder.isTypeSupported === 'function' &&
      MediaRecorder.isTypeSupported(mime)
    ) {
      return mime;
    }
  }
  return 'audio/webm';
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

/** Converts a recorded audio Blob into a validated `RecordedAudio` payload. */
export async function blobToRecordedAudio(
  blob: Blob,
  mimeType: SupportedAudioMime,
  durationSec: number,
): Promise<RecordedAudio> {
  const buffer = await blob.arrayBuffer();
  const stripped = bytesToBase64(new Uint8Array(buffer));
  if (!stripped || stripped.length > MAX_AUDIO_BASE64_LENGTH) {
    throw new Error('audioTooLarge');
  }

  return {
    mimeType,
    dataBase64: stripped,
    durationSec: Math.max(1, Math.min(60, Math.round(durationSec))),
    sizeBytes: blob.size,
  };
}
