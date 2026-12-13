import type { CoarseCoordsSchema } from '../schemas/incidentInput.js';
import type { z } from 'zod';

/** Coarse coordinates rounded to 2 decimal places (~1.1 km). */
export type CoarseCoords = z.infer<typeof CoarseCoordsSchema>;

/** Rounds latitude and longitude to 2 decimal places for privacy. */
export function roundToCoarseCoords(lat: number, lng: number): CoarseCoords {
  return {
    lat: Math.round(lat * 100) / 100,
    lng: Math.round(lng * 100) / 100,
  };
}

/**
 * Requests browser geolocation only when explicitly triggered by the user,
 * returning 2-decimal rounded coordinates.
 */
export function requestCoarseLocation(): Promise<CoarseCoords> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return Promise.reject(new Error('locationUnsupported'));
  }

  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve(roundToCoarseCoords(pos.coords.latitude, pos.coords.longitude)),
      () => reject(new Error('locationDenied')),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    );
  });
}
