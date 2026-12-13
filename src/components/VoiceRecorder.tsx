import { useCallback, useEffect, useRef, useState } from 'react';
import { formatMessage, useI18n } from '../i18n/index.js';
import { blobToRecordedAudio, pickAudioMimeType } from '../pipeline/audioUtils.js';
import { MAX_AUDIO_SECONDS, type RecordedAudio } from '../schemas/incidentInput.js';

interface VoiceRecorderProps {
  value: RecordedAudio | undefined;
  onChange: (audio: RecordedAudio | undefined) => void;
}

type RecorderState = 'idle' | 'recording' | 'recorded';

/**
 * Browser MediaRecorder voice note capture capped at 60 seconds,
 * with a visible timer and re-record/delete controls.
 */
export function VoiceRecorder({ value, onChange }: VoiceRecorderProps) {
  const { t } = useI18n();
  const [state, setState] = useState<RecorderState>(value ? 'recorded' : 'idle');
  const [elapsed, setElapsed] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);

  const cleanupMedia = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    recorderRef.current = null;
  }, []);

  useEffect(() => cleanupMedia, [cleanupMedia]);

  const stopRecording = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.stop();
    }
  }, []);

  const startRecording = async () => {
    setErrorMsg(null);
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setErrorMsg(t.errors.micUnsupported);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = pickAudioMimeType();
      const recorder = new MediaRecorder(stream, { mimeType });

      streamRef.current = stream;
      recorderRef.current = recorder;
      chunksRef.current = [];
      elapsedRef.current = 0;
      setElapsed(0);
      setState('recording');

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };

      recorder.onstop = async () => {
        const finalDuration = Math.max(1, elapsedRef.current);
        const blob = new Blob(chunksRef.current, { type: mimeType });
        cleanupMedia();
        try {
          const payload = await blobToRecordedAudio(blob, mimeType, finalDuration);
          onChange(payload);
          setState('recorded');
        } catch {
          setErrorMsg(t.errors.micUnsupported);
          setState('idle');
        }
      };

      recorder.start();
      timerRef.current = window.setInterval(() => {
        elapsedRef.current += 1;
        setElapsed(elapsedRef.current);
        if (elapsedRef.current >= MAX_AUDIO_SECONDS) {
          stopRecording();
        }
      }, 1000);
    } catch {
      cleanupMedia();
      setErrorMsg(t.errors.micDenied);
      setState('idle');
    }
  };

  const handleDelete = () => {
    onChange(undefined);
    setElapsed(0);
    setState('idle');
    setErrorMsg(null);
  };

  return (
    <div className="field-group">
      <p className="field-label" id="voice-label">
        {t.voiceLabel}
      </p>

      <div className="action-row" aria-labelledby="voice-label">
        {state === 'idle' && (
          <button type="button" className="btn btn-secondary" onClick={startRecording}>
            {t.startRecording}
          </button>
        )}

        {state === 'recording' && (
          <>
            <button type="button" className="btn btn-danger" onClick={stopRecording}>
              {t.stopRecording}
            </button>
            <span className="timer-badge" aria-live="polite">
              {formatMessage(t.recordingStatus, { seconds: elapsed })}
            </span>
          </>
        )}

        {state === 'recorded' && value && (
          <>
            <span className="status-text" aria-live="polite">
              {formatMessage(t.recordedReady, { seconds: value.durationSec })}
            </span>
            <button type="button" className="btn btn-secondary" onClick={startRecording}>
              {t.reRecord}
            </button>
            <button type="button" className="btn btn-ghost" onClick={handleDelete}>
              {t.deleteRecording}
            </button>
          </>
        )}
      </div>

      {errorMsg && (
        <p className="error-text" role="alert">
          {errorMsg}
        </p>
      )}
    </div>
  );
}
