import { z } from 'zod';

/** Maximum number of images allowed per report. */
export const MAX_IMAGES = 3;

/** Maximum voice note length in seconds. */
export const MAX_AUDIO_SECONDS = 60;

/** Maximum longest-edge dimension for processed JPEG images. */
export const MAX_IMAGE_DIMENSION = 1280;

/** Maximum encoded base64 length per processed JPEG (~600 KB binary). */
export const MAX_IMAGE_BASE64_LENGTH = 820_000;

/** Maximum encoded base64 length for a 60s audio clip (~1.5 MB binary). */
export const MAX_AUDIO_BASE64_LENGTH = 2_100_000;

/** Supported UI and analysis languages. */
export const LanguageSchema = z.enum(['en', 'hi']);

/** Supported language codes. */
export type Language = z.infer<typeof LanguageSchema>;

/** Coarse 2-decimal coordinates (~1.1 km precision). */
export const CoarseCoordsSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

/** Optional user-supplied location (typed place name or coarse coords). */
export const OptionalLocationSchema = z
  .object({
    placeName: z.string().trim().max(120).optional(),
    coords: CoarseCoordsSchema.optional(),
  })
  .refine(
    (loc) => Boolean(loc.placeName) || Boolean(loc.coords),
    'Provide a place name or coarse coordinates when location is included.',
  );

/** A single EXIF-stripped, downscaled JPEG image. */
export const ProcessedImageSchema = z.object({
  id: z.string().min(1).max(64),
  mimeType: z.literal('image/jpeg'),
  dataBase64: z.string().min(1).max(MAX_IMAGE_BASE64_LENGTH),
  width: z.number().int().min(1).max(MAX_IMAGE_DIMENSION),
  height: z.number().int().min(1).max(MAX_IMAGE_DIMENSION),
  sizeBytes: z.number().int().positive(),
});

/** Processed image payload type. */
export type ProcessedImage = z.infer<typeof ProcessedImageSchema>;

/** Recorded browser voice note payload. */
export const RecordedAudioSchema = z.object({
  mimeType: z.enum(['audio/webm', 'audio/mp4', 'audio/ogg', 'audio/mpeg']),
  dataBase64: z.string().min(1).max(MAX_AUDIO_BASE64_LENGTH),
  durationSec: z.number().min(1).max(MAX_AUDIO_SECONDS),
  sizeBytes: z.number().int().positive(),
});

/** Recorded audio payload type. */
export type RecordedAudio = z.infer<typeof RecordedAudioSchema>;

/**
 * Shared input schema used by both client form validation and `/api/analyze`.
 * Accepts English, Hindi (Devanagari), or Hinglish text, up to 3 JPEG images,
 * and an optional voice note. At least one input is required.
 */
export const IncidentInputSchema = z
  .object({
    text: z.string().trim().max(4000).default(''),
    images: z.array(ProcessedImageSchema).max(MAX_IMAGES).default([]),
    audio: RecordedAudioSchema.optional(),
    uiLanguage: LanguageSchema,
    responseLanguage: LanguageSchema,
    location: OptionalLocationSchema.optional(),
  })
  .refine((data) => data.text.length > 0 || data.images.length > 0 || data.audio !== undefined, {
    message: 'Add a description, at least one photo, or a voice note.',
    path: ['text'],
  });

/** Validated incident input type. */
export type IncidentInput = z.infer<typeof IncidentInputSchema>;
