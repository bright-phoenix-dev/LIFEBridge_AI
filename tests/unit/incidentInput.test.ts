import { afterEach, describe, expect, it, vi } from 'vitest';
import { detectResponseLanguage } from '../../src/i18n/index.js';
import { requestCoarseLocation, roundToCoarseCoords } from '../../src/pipeline/locationUtils.js';
import { IncidentInputSchema } from '../../src/schemas/incidentInput.js';

describe('IncidentInputSchema & language detection', () => {
  it('rejects completely empty submissions', () => {
    const res = IncidentInputSchema.safeParse({
      text: '   ',
      images: [],
      uiLanguage: 'en',
      responseLanguage: 'en',
    });
    expect(res.success).toBe(false);
  });

  it('accepts Hinglish text and detects Hindi response language', () => {
    const text = 'Yahan pul ke paas bahut paani bhar gaya hai, madad karo';
    const lang = detectResponseLanguage(text, 'en');
    expect(lang).toBe('hi');

    const res = IncidentInputSchema.safeParse({
      text,
      images: [],
      uiLanguage: 'en',
      responseLanguage: lang,
    });
    expect(res.success).toBe(true);
  });

  it('detects Devanagari Hindi and plain English accurately', () => {
    expect(detectResponseLanguage('यहाँ आग लग गई है', 'en')).toBe('hi');
    expect(detectResponseLanguage('Power line down on main road', 'hi')).toBe('en');
    expect(detectResponseLanguage('', 'hi')).toBe('hi');
  });

  it('rejects more than 3 images and audio longer than 60s', () => {
    const img = {
      id: '1',
      mimeType: 'image/jpeg' as const,
      dataBase64: 'abc',
      width: 100,
      height: 100,
      sizeBytes: 3,
    };
    const tooMany = IncidentInputSchema.safeParse({
      text: '',
      images: [img, img, img, img],
      uiLanguage: 'en',
      responseLanguage: 'en',
    });
    expect(tooMany.success).toBe(false);

    const tooLongAudio = IncidentInputSchema.safeParse({
      text: '',
      images: [],
      audio: {
        mimeType: 'audio/webm',
        dataBase64: 'abc',
        durationSec: 61,
        sizeBytes: 10,
      },
      uiLanguage: 'en',
      responseLanguage: 'en',
    });
    expect(tooLongAudio.success).toBe(false);
  });

  it('rounds coordinates to 2 decimal places', () => {
    expect(roundToCoarseCoords(22.307159, 73.181219)).toEqual({
      lat: 22.31,
      lng: 73.18,
    });
  });

  describe('requestCoarseLocation', () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('resolves rounded 2-decimal coordinates when geolocation succeeds', async () => {
      Object.defineProperty(navigator, 'geolocation', {
        configurable: true,
        value: {
          getCurrentPosition: (
            ok: (pos: { coords: { latitude: number; longitude: number } }) => void,
          ) => ok({ coords: { latitude: 22.307159, longitude: 73.181219 } }),
        },
      });
      await expect(requestCoarseLocation()).resolves.toEqual({ lat: 22.31, lng: 73.18 });
    });

    it('rejects with locationDenied on error and locationUnsupported when missing', async () => {
      Object.defineProperty(navigator, 'geolocation', {
        configurable: true,
        value: {
          getCurrentPosition: (_ok: unknown, err: () => void) => err(),
        },
      });
      await expect(requestCoarseLocation()).rejects.toThrow('locationDenied');

      Object.defineProperty(navigator, 'geolocation', {
        configurable: true,
        value: undefined,
      });
      await expect(requestCoarseLocation()).rejects.toThrow('locationUnsupported');
    });
  });
});
