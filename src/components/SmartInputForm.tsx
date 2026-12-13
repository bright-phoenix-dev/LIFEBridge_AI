import { useState, type ChangeEvent, type FormEvent } from 'react';
import { detectResponseLanguage, formatMessage, useI18n } from '../i18n/index.js';
import { ImageProcessError, processImageFile } from '../pipeline/imageProcessor.js';
import { requestCoarseLocation, type CoarseCoords } from '../pipeline/locationUtils.js';
import {
  IncidentInputSchema,
  MAX_IMAGES,
  type IncidentInput,
  type ProcessedImage,
  type RecordedAudio,
} from '../schemas/incidentInput.js';
import { LocationFieldset } from './LocationFieldset.js';
import { PhotoUploadField } from './PhotoUploadField.js';
import { VoiceRecorder } from './VoiceRecorder.js';

/** Props for `SmartInputForm`. */
export interface SmartInputFormProps {
  onSubmitReport: (input: IncidentInput) => void | Promise<void>;
  isSubmitting?: boolean;
}

/**
 * Accessible mobile-first incident report form supporting text (EN/HI/Hinglish),
 * up to 3 EXIF-stripped JPEG images, a 60s voice note, and optional location.
 */
export function SmartInputForm({ onSubmitReport, isSubmitting = false }: SmartInputFormProps) {
  const { language, toggleLanguage, t } = useI18n();
  const [text, setText] = useState('');
  const [images, setImages] = useState<ProcessedImage[]>([]);
  const [audio, setAudio] = useState<RecordedAudio | undefined>(undefined);
  const [placeName, setPlaceName] = useState('');
  const [coords, setCoords] = useState<CoarseCoords | undefined>(undefined);
  const [processingPhotos, setProcessingPhotos] = useState(false);
  const [loadingLoc, setLoadingLoc] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleImageSelect = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length === 0) return;

    setError(null);
    if (images.length + files.length > MAX_IMAGES) {
      setError(t.errors.tooManyImages);
      return;
    }

    setProcessingPhotos(true);
    try {
      const processed: ProcessedImage[] = [];
      for (const file of files) {
        processed.push(await processImageFile(file));
      }
      setImages((prev) => [...prev, ...processed]);
    } catch (err) {
      setError(err instanceof ImageProcessError ? t.errors[err.code] : t.errors.imageUnreadable);
    } finally {
      setProcessingPhotos(false);
    }
  };

  const handleCoarseLocation = async () => {
    setError(null);
    setLoadingLoc(true);
    try {
      setCoords(await requestCoarseLocation());
    } catch (err) {
      const key =
        err instanceof Error && err.message === 'locationUnsupported'
          ? 'locationUnsupported'
          : 'locationDenied';
      setError(t.errors[key]);
    } finally {
      setLoadingLoc(false);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    const trimmedPlace = placeName.trim();
    const location =
      trimmedPlace || coords ? { placeName: trimmedPlace || undefined, coords } : undefined;

    const parsed = IncidentInputSchema.safeParse({
      text,
      images,
      audio,
      uiLanguage: language,
      responseLanguage: detectResponseLanguage(text, language),
      location,
    });

    if (!parsed.success) {
      setError(t.errors.emptyReport);
      return;
    }
    await onSubmitReport(parsed.data);
  };

  return (
    <main className="container">
      <header className="top-bar">
        <h1 className="brand-title">{t.appName}</h1>
        <button
          type="button"
          className="btn btn-secondary"
          aria-label={t.languageToggleLabel}
          onClick={toggleLanguage}
        >
          {t.languageToggleShort}
        </button>
      </header>

      <section className="emergency-strip" aria-label={t.emergencyDisclaimer}>
        <p>{t.emergencyDisclaimer}</p>
        <a href="tel:112" className="btn btn-danger">
          {t.call112}
        </a>
      </section>

      <form onSubmit={handleSubmit} noValidate aria-busy={isSubmitting}>
        <h2>{t.formHeading}</h2>
        <p className="helper-text">{t.formIntro}</p>

        <div className="field-group">
          <label htmlFor="incident-text" className="field-label">
            {t.textLabel}
          </label>
          <textarea
            id="incident-text"
            rows={4}
            maxLength={4000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t.textPlaceholder}
          />
          <span className="char-count">{formatMessage(t.textCount, { count: text.length })}</span>
        </div>

        <PhotoUploadField
          images={images}
          processingPhotos={processingPhotos}
          onSelect={handleImageSelect}
          onRemove={(id) => setImages((prev) => prev.filter((item) => item.id !== id))}
        />

        <VoiceRecorder value={audio} onChange={setAudio} />

        <LocationFieldset
          placeName={placeName}
          onPlaceNameChange={setPlaceName}
          coords={coords}
          loadingLoc={loadingLoc}
          onRequestCoarseLocation={handleCoarseLocation}
          onClearCoords={() => setCoords(undefined)}
        />

        <aside className="privacy-box" aria-label={t.privacyTitle}>
          <h3>{t.privacyTitle}</h3>
          <p>{t.privacyBody}</p>
        </aside>

        {error && (
          <p className="error-text" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="btn btn-primary submit-btn"
          disabled={isSubmitting || processingPhotos}
        >
          {isSubmitting ? t.submitting : t.submitButton}
        </button>
      </form>
    </main>
  );
}
