import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  computeTargetDimensions,
  ImageProcessError,
  processImageFile,
} from '../../src/pipeline/imageProcessor.js';

describe('imageProcessor', () => {
  const revokeSpy = vi.fn();
  const drawImageSpy = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:mock-url'),
      revokeObjectURL: revokeSpy,
    });

    class MockImage {
      public naturalWidth = 2560;
      public naturalHeight = 1280;
      public onload: (() => void) | null = null;
      public onerror: (() => void) | null = null;
      public set src(_val: string) {
        queueMicrotask(() => this.onload?.());
      }
    }
    vi.stubGlobal('Image', MockImage);

    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      if (tag === 'canvas') {
        return {
          width: 0,
          height: 0,
          getContext: () => ({ drawImage: drawImageSpy }),
          toDataURL: () => 'data:image/jpeg;base64,MOCKJPEGDATA',
        } as unknown as HTMLCanvasElement;
      }
      return document.createElementNS('http://www.w3.org/1999/xhtml', tag);
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    revokeSpy.mockClear();
    drawImageSpy.mockClear();
  });

  it('computes downscaled dimensions preserving aspect ratio', () => {
    expect(computeTargetDimensions(2560, 1280)).toEqual({ width: 1280, height: 640 });
    expect(computeTargetDimensions(600, 800)).toEqual({ width: 600, height: 800 });
  });

  it('re-encodes to JPEG via canvas (stripping EXIF) and revokes original URL', async () => {
    const file = new File(['raw-bytes'], 'photo.png', { type: 'image/png' });
    const result = await processImageFile(file);

    expect(result.mimeType).toBe('image/jpeg');
    expect(result.width).toBe(1280);
    expect(result.height).toBe(640);
    expect(result.dataBase64).toBe('MOCKJPEGDATA');
    expect(drawImageSpy).toHaveBeenCalledOnce();
    expect(revokeSpy).toHaveBeenCalledWith('blob:mock-url');
  });

  it('rejects unsupported MIME types', async () => {
    const bad = new File(['hello'], 'doc.pdf', { type: 'application/pdf' });
    await expect(processImageFile(bad)).rejects.toThrow(ImageProcessError);
  });
});
