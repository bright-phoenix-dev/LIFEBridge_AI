import type { ResourceType } from '../schemas/analysisResult.js';
import type { Language } from '../schemas/incidentInput.js';

/** Bilingual plain-language copy for directory cards. */
export interface LocalizedText {
  en: string;
  hi: string;
}

/** A single curated entry in the local emergency directory. */
export interface ResourceEntry {
  id: string;
  type: ResourceType;
  name: LocalizedText;
  description: LocalizedText;
  /** National helpline digits only; `tel:` links render only when `verified: true`. */
  phone?: string;
  howToReach: LocalizedText;
  /** Official government/public portal URL (only where certain it exists). */
  portalUrl?: string;
  /** Optional map search query (e.g., "nearest hospital"). */
  mapSearchQuery?: string;
  /** Official source URL used to verify this entry. */
  sourceUrl: string;
  /** ISO date (YYYY-MM-DD) when this entry was last checked. */
  lastVerified: string;
  /** Set to `true` only after manual verification against `sourceUrl`. */
  verified: boolean;
}

/** Map-search directory entries for locating nearby hospitals, police, and shelters. */
export const MAP_RESOURCE_ENTRIES: readonly ResourceEntry[] = [
  {
    id: 'map-nearest-hospital',
    type: 'ambulance',
    name: { en: 'Find nearest hospital', hi: 'नज़दीकी अस्पताल खोजें' },
    description: {
      en: 'Opens a map search for hospitals near you or your typed area.',
      hi: 'आपके पास या आपके बताए इलाके में अस्पतालों के लिए मैप खोज खोलता है।',
    },
    howToReach: { en: 'Open map search in a new tab.', hi: 'नए टैब में मैप खोज खोलें।' },
    mapSearchQuery: 'nearest hospital',
    sourceUrl: 'https://www.mohfw.gov.in/',
    lastVerified: '2026-12-13',
    verified: false,
  },
  {
    id: 'map-nearest-police',
    type: 'police',
    name: { en: 'Find nearest police station', hi: 'नज़दीकी पुलिस थाना खोजें' },
    description: {
      en: 'Opens a map search for police stations near you or your typed area.',
      hi: 'आपके पास या आपके बताए इलाके में पुलिस थानों के लिए मैप खोज खोलता है।',
    },
    howToReach: { en: 'Open map search in a new tab.', hi: 'नए टैब में मैप खोज खोलें।' },
    mapSearchQuery: 'nearest police station',
    sourceUrl: 'https://112.gov.in/',
    lastVerified: '2026-12-13',
    verified: false,
  },
  {
    id: 'map-nearest-shelter',
    type: 'disaster_management',
    name: { en: 'Find nearest emergency shelter', hi: 'नज़दीकी आपातकालीन आश्रय खोजें' },
    description: {
      en: 'Opens a map search for relief camps or shelters near you or your typed area.',
      hi: 'आपके पास या आपके बताए इलाके में राहत शिविर या आश्रय के लिए मैप खोज खोलता है।',
    },
    howToReach: { en: 'Open map search in a new tab.', hi: 'नए टैब में मैप खोज खोलें।' },
    mapSearchQuery: 'nearest emergency shelter',
    sourceUrl: 'https://ndma.gov.in/',
    lastVerified: '2026-12-13',
    verified: false,
  },
];

/** Helper to read localized text safely. */
export function pickLocalized(text: LocalizedText, lang: Language): string {
  return text[lang];
}
