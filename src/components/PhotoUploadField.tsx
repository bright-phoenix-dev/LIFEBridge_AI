import type { ChangeEvent } from 'react';
import { formatMessage, useI18n } from '../i18n/index.js';
import { MAX_IMAGES, type ProcessedImage } from '../schemas/incidentInput.js';

/** Props for the EXIF-stripped photo upload field. */
export interface PhotoUploadFieldProps {
  images: readonly ProcessedImage[];
  processingPhotos: boolean;
  onSelect: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemove: (id: string) => void;
}

/** Photo selector and preview list capped at `MAX_IMAGES`. */
export function PhotoUploadField({
  images,
  processingPhotos,
  onSelect,
  onRemove,
}: PhotoUploadFieldProps) {
  const { t } = useI18n();

  return (
    <div className="field-group">
      <label htmlFor="incident-photos" className="field-label">
        {t.photosLabel}
      </label>
      <input
        id="incident-photos"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        disabled={processingPhotos || images.length >= MAX_IMAGES}
        onChange={onSelect}
      />
      {processingPhotos && (
        <p className="status-text" aria-live="polite">
          {t.processingPhotos}
        </p>
      )}
      {images.length > 0 && (
        <ul className="photo-list">
          {images.map((img, idx) => (
            <li key={img.id} className="photo-item">
              <img
                src={`data:image/jpeg;base64,${img.dataBase64}`}
                alt={`Uploaded preview ${idx + 1}`}
                width={64}
                height={64}
              />
              <button type="button" className="btn btn-ghost" onClick={() => onRemove(img.id)}>
                {formatMessage(t.removePhoto, { index: idx + 1 })}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
