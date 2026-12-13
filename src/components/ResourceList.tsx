import { useState } from 'react';
import { pickLocalized, RESOURCE_DIRECTORY, type ResourceEntry } from '../data/resources.js';
import { useI18n } from '../i18n/index.js';
import type { IncidentCategory, ResourceType } from '../schemas/analysisResult.js';
import {
  loadLocalContacts,
  saveLocalContacts,
  type LocalContact,
} from '../services/localContactsStorage.js';
import { buildMapSearchUrl, resolveResources } from '../services/resourceMapper.js';
import { LocalContactForm } from './LocalContactForm.js';

interface ResourceListProps {
  category: IncidentCategory;
  recommendedResourceTypes?: readonly ResourceType[];
  placeName?: string;
  /** Optional directory override (used in tests to verify `verified: true` vs `false`). */
  directory?: readonly ResourceEntry[];
}

const LABELS = {
  en: {
    heading: 'Emergency & Support Contacts',
    unverifiedBanner:
      'Warning: One or more listed resources are marked unverified. Confirm details on the official source before relying on them.',
    unverifiedBadge: 'Unverified entry',
    verifiedBadge: 'Verified',
    callPrefix: 'Call',
    portalLink: 'Official portal',
    mapLink: 'Open map search',
    sourceLabel: 'Source:',
    lastVerifiedLabel: 'Last checked:',
    localHeading: 'Your saved local contacts',
    localBadge: 'Added by you, unverified',
    removeLocal: 'Remove',
  },
  hi: {
    heading: 'आपातकालीन और सहायता संपर्क',
    unverifiedBanner:
      'चेतावनी: नीचे दिए गए एक या अधिक संसाधन अभी असत्यापित हैं। उपयोग से पहले आधिकारिक स्रोत पर पुष्टि करें।',
    unverifiedBadge: 'असत्यापित प्रविष्टि',
    verifiedBadge: 'सत्यापित',
    callPrefix: 'कॉल करें',
    portalLink: 'आधिकारिक पोर्टल',
    mapLink: 'मैप खोज खोलें',
    sourceLabel: 'स्रोत:',
    lastVerifiedLabel: 'अंतिम जाँच:',
    localHeading: 'आपके सहेजे गए स्थानीय संपर्क',
    localBadge: 'आपके द्वारा जोड़ा गया, असत्यापित',
    removeLocal: 'हटाएं',
  },
} as const;

/**
 * Displays curated directory resources mapped strictly from category and
 * AI resource types (never raw AI phone strings), plus on-device local contacts.
 */
export function ResourceList({
  category,
  recommendedResourceTypes = [],
  placeName,
  directory = RESOURCE_DIRECTORY,
}: ResourceListProps) {
  const { language } = useI18n();
  const l = LABELS[language];

  const [localContacts, setLocalContacts] = useState<LocalContact[]>(() => loadLocalContacts());

  const entries = resolveResources(category, recommendedResourceTypes, directory);
  const hasUnverified = entries.some((entry) => !entry.verified);

  const handleAddLocal = (contact: LocalContact) => {
    const next = [contact, ...localContacts];
    setLocalContacts(next);
    saveLocalContacts(next);
  };

  const handleRemoveLocal = (id: string) => {
    const next = localContacts.filter((c) => c.id !== id);
    setLocalContacts(next);
    saveLocalContacts(next);
  };

  return (
    <section aria-labelledby="resources-heading">
      <h2 id="resources-heading">{l.heading}</h2>

      {hasUnverified && (
        <div className="unverified-banner" role="status">
          <span aria-hidden="true">⚠ </span>
          <strong>{l.unverifiedBanner}</strong>
        </div>
      )}

      <ul className="resource-list">
        {entries.map((entry) => (
          <li key={entry.id} className="resource-card">
            <div className="resource-header">
              <h3>{pickLocalized(entry.name, language)}</h3>
              <span className={entry.verified ? 'badge-verified' : 'badge-unverified'}>
                <span aria-hidden="true">{entry.verified ? '✓ ' : '⚠ '}</span>
                {entry.verified ? l.verifiedBadge : l.unverifiedBadge}
              </span>
            </div>

            <p>{pickLocalized(entry.description, language)}</p>
            <p>{pickLocalized(entry.howToReach, language)}</p>

            <div className="action-row">
              {entry.verified && entry.phone && (
                <a href={`tel:${entry.phone}`} className="btn btn-primary">
                  {l.callPrefix} {entry.phone}
                </a>
              )}

              {entry.portalUrl && (
                <a
                  href={entry.portalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary"
                >
                  {l.portalLink}
                </a>
              )}

              {entry.mapSearchQuery && (
                <a
                  href={buildMapSearchUrl(entry.mapSearchQuery, placeName)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary"
                >
                  {l.mapLink}
                </a>
              )}
            </div>

            <p className="resource-meta">
              {l.sourceLabel}{' '}
              <a href={entry.sourceUrl} target="_blank" rel="noopener noreferrer">
                {entry.sourceUrl}
              </a>{' '}
              · {l.lastVerifiedLabel} <time>{entry.lastVerified}</time>
            </p>
          </li>
        ))}
      </ul>

      {localContacts.length > 0 && (
        <div className="local-contacts-section">
          <h3>{l.localHeading}</h3>
          <ul className="resource-list">
            {localContacts.map((contact) => (
              <li key={contact.id} className="resource-card">
                <div className="resource-header">
                  <strong>{contact.name}</strong>
                  <span className="badge-unverified">
                    <span aria-hidden="true">⚠ </span>
                    {l.localBadge}
                  </span>
                </div>
                <p>{contact.phone}</p>
                {contact.note && <p>{contact.note}</p>}
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => handleRemoveLocal(contact.id)}
                >
                  {l.removeLocal}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <LocalContactForm onAdd={handleAddLocal} />
    </section>
  );
}
