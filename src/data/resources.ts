import type { Language } from '../schemas/incidentInput.js';
import type { ResourceType } from '../schemas/analysisResult.js';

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

/**
 * Curated local emergency directory for India.
 * All national numbers start as `verified: false` until manually confirmed.
 */
export const RESOURCE_DIRECTORY: readonly ResourceEntry[] = [
  {
    id: 'erss-112',
    type: 'emergency_112',
    name: { en: 'Unified Emergency Response (112)', hi: 'एकीकृत आपातकालीन सेवा (112)' },
    description: {
      en: 'Single national number for police, fire, medical, and disaster emergencies.',
      hi: 'पुलिस, आग, मेडिकल और आपदा आपातकाल के लिए एक राष्ट्रीय नंबर।',
    },
    phone: '112',
    howToReach: { en: 'Dial 112 from any phone.', hi: 'किसी भी फोन से 112 डायल करें।' },
    portalUrl: 'https://112.gov.in/',
    sourceUrl: 'https://112.gov.in/',
    lastVerified: '2026-12-13',
    verified: false,
  },
  {
    id: 'police-100',
    type: 'police',
    name: { en: 'Police (100)', hi: 'पुलिस (100)' },
    description: {
      en: 'Emergency police assistance and public safety response.',
      hi: 'आपातकालीन पुलिस सहायता और जन सुरक्षा।',
    },
    phone: '100',
    howToReach: { en: 'Dial 100 or 112.', hi: '100 या 112 डायल करें।' },
    portalUrl: 'https://112.gov.in/',
    sourceUrl: 'https://112.gov.in/',
    lastVerified: '2026-12-13',
    verified: false,
  },
  {
    id: 'fire-101',
    type: 'fire_service',
    name: { en: 'Fire Services (101)', hi: 'अग्निशमन सेवा (101)' },
    description: {
      en: 'Fire fighting and rescue services.',
      hi: 'आग बुझाने और बचाव सेवाएं।',
    },
    phone: '101',
    howToReach: { en: 'Dial 101 or 112.', hi: '101 या 112 डायल करें।' },
    portalUrl: 'https://ndma.gov.in/',
    sourceUrl: 'https://ndma.gov.in/',
    lastVerified: '2026-12-13',
    verified: false,
  },
  {
    id: 'ambulance-102',
    type: 'ambulance',
    name: { en: 'Ambulance Service (102)', hi: 'एम्बुलेंस सेवा (102)' },
    description: {
      en: 'National ambulance helpline for medical transport.',
      hi: 'चिकित्सा परिवहन के लिए राष्ट्रीय एम्बुलेंस हेल्पलाइन।',
    },
    phone: '102',
    howToReach: { en: 'Dial 102 or 112.', hi: '102 या 112 डायल करें।' },
    portalUrl: 'https://www.mohfw.gov.in/',
    sourceUrl: 'https://www.mohfw.gov.in/',
    lastVerified: '2026-12-13',
    verified: false,
  },
  {
    id: 'ambulance-108',
    type: 'ambulance',
    name: { en: 'Emergency Ambulance (108)', hi: 'आपातकालीन एम्बुलेंस (108)' },
    description: {
      en: 'Emergency medical and trauma ambulance response across many states.',
      hi: 'कई राज्यों में आपातकालीन चिकित्सा और ट्रॉमा एम्बुलेंस सेवा।',
    },
    phone: '108',
    howToReach: { en: 'Dial 108 or 112.', hi: '108 या 112 डायल करें।' },
    portalUrl: 'https://www.mohfw.gov.in/',
    sourceUrl: 'https://www.mohfw.gov.in/',
    lastVerified: '2026-12-13',
    verified: false,
  },
  {
    id: 'child-1098',
    type: 'child_helpline',
    name: { en: 'Child Helpline (1098)', hi: 'चाइल्ड हेल्पलाइन (1098)' },
    description: {
      en: '24/7 emergency assistance for children in distress or missing children.',
      hi: 'संकट में या लापता बच्चों के लिए 24/7 आपातकालीन सहायता।',
    },
    phone: '1098',
    howToReach: { en: 'Dial 1098.', hi: '1098 डायल करें।' },
    portalUrl: 'https://wcd.nic.in/',
    sourceUrl: 'https://wcd.nic.in/',
    lastVerified: '2026-12-13',
    verified: false,
  },
  {
    id: 'women-1091',
    type: 'women_helpline',
    name: { en: 'Women Helpline (1091)', hi: 'महिला हेल्पलाइन (1091)' },
    description: {
      en: 'Emergency police helpline for women in distress.',
      hi: 'संकट में महिलाओं के लिए आपातकालीन पुलिस हेल्पलाइन।',
    },
    phone: '1091',
    howToReach: { en: 'Dial 1091 or 112.', hi: '1091 या 112 डायल करें।' },
    portalUrl: 'https://wcd.nic.in/',
    sourceUrl: 'https://wcd.nic.in/',
    lastVerified: '2026-12-13',
    verified: false,
  },
  {
    id: 'state-sdma-action',
    type: 'disaster_management',
    name: {
      en: 'State or District Disaster Management Authority',
      hi: 'राज्य या जिला आपदा प्रबंधन प्राधिकरण',
    },
    description: {
      en: 'Contact your state or district disaster management authority for local relief, shelters, and advisories.',
      hi: 'स्थानीय राहत, आश्रय और सूचना के लिए अपने राज्य या जिला आपदा प्रबंधन प्राधिकरण से संपर्क करें।',
    },
    howToReach: {
      en: 'Open the official NDMA portal to find your state/district authority.',
      hi: 'अपने राज्य/जिला प्राधिकरण को खोजने के लिए आधिकारिक NDMA पोर्टल खोलें।',
    },
    portalUrl: 'https://ndma.gov.in/',
    sourceUrl: 'https://ndma.gov.in/',
    lastVerified: '2026-12-13',
    verified: false,
  },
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
