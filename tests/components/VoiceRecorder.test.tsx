import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { VoiceRecorder } from '../../src/components/VoiceRecorder.js';
import { I18nProvider } from '../../src/i18n/index.js';

class FakeMediaRecorder {
  public static isTypeSupported = () => true;
  public state: 'inactive' | 'recording' = 'inactive';
  public ondataavailable: ((e: { data: Blob }) => void) | null = null;
  public onstop: (() => void) | null = null;

  public start() {
    this.state = 'recording';
  }
  public stop() {
    this.state = 'inactive';
    this.ondataavailable?.({ data: new Blob(['audio-data'], { type: 'audio/webm' }) });
    this.onstop?.();
  }
}

describe('VoiceRecorder', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('MediaRecorder', FakeMediaRecorder);
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi.fn().mockResolvedValue({
          getTracks: () => [{ stop: vi.fn() }],
        }),
      },
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('records, updates timer, stops, and allows delete', async () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <I18nProvider>
        <VoiceRecorder value={undefined} onChange={onChange} />
      </I18nProvider>,
    );

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /start recording/i }));
    });

    await act(async () => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.getByText(/3s \/ 60s/i)).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /stop recording/i }));
    });

    expect(onChange).toHaveBeenCalled();
    const saved = onChange.mock.calls[0]?.[0];

    rerender(
      <I18nProvider>
        <VoiceRecorder value={saved} onChange={onChange} />
      </I18nProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: /delete recording/i }));
    expect(onChange).toHaveBeenLastCalledWith(undefined);
  });

  it('automatically stops recording at the 60-second limit', async () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <I18nProvider>
        <VoiceRecorder value={undefined} onChange={onChange} />
      </I18nProvider>,
    );

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /start recording/i }));
    });

    await act(async () => {
      vi.advanceTimersByTime(60_000);
    });

    expect(onChange).toHaveBeenCalledOnce();
    const saved = onChange.mock.calls[0]?.[0];
    expect(saved?.durationSec).toBe(60);

    rerender(
      <I18nProvider>
        <VoiceRecorder value={saved} onChange={onChange} />
      </I18nProvider>,
    );
    expect(screen.getByText(/voice note saved \(60s\)/i)).toBeInTheDocument();
  });
});
