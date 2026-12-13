import { formatMessage, useI18n } from '../i18n/index.js';
import type { CoarseCoords } from '../pipeline/locationUtils.js';

/** Props for the optional location fieldset in `SmartInputForm`. */
export interface LocationFieldsetProps {
  placeName: string;
  onPlaceNameChange: (value: string) => void;
  coords: CoarseCoords | undefined;
  loadingLoc: boolean;
  onRequestCoarseLocation: () => void;
  onClearCoords: () => void;
}

/** Optional place name and 2-decimal coarse location controls. */
export function LocationFieldset({
  placeName,
  onPlaceNameChange,
  coords,
  loadingLoc,
  onRequestCoarseLocation,
  onClearCoords,
}: LocationFieldsetProps) {
  const { t } = useI18n();

  return (
    <fieldset className="field-group">
      <legend className="field-label">{t.locationHeading}</legend>
      <label htmlFor="place-name" className="sr-only">
        {t.locationInputLabel}
      </label>
      <input
        id="place-name"
        type="text"
        maxLength={120}
        value={placeName}
        onChange={(e) => onPlaceNameChange(e.target.value)}
        placeholder={t.locationPlaceholder}
      />
      <div className="action-row">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={loadingLoc}
          onClick={onRequestCoarseLocation}
        >
          {loadingLoc ? t.gettingLocation : t.useCoarseLocation}
        </button>
        {coords && (
          <button type="button" className="btn btn-ghost" onClick={onClearCoords}>
            {t.clearLocation}
          </button>
        )}
      </div>
      {coords && (
        <p className="status-text" aria-live="polite">
          {formatMessage(t.coarseCoordsLabel, {
            lat: coords.lat.toFixed(2),
            lng: coords.lng.toFixed(2),
          })}
        </p>
      )}
    </fieldset>
  );
}
