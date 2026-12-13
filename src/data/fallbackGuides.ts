import type { ActionPlan } from '../schemas/analysisResult.js';
import type { Language } from '../schemas/incidentInput.js';
import { EXTRA_FALLBACK_GUIDES } from './fallbackGuidesExtra.js';

/** The 7 curated offline fallback categories. */
export const FALLBACK_CATEGORIES = [
  'flood',
  'accident',
  'medical',
  'missing_person',
  'fire',
  'food_shortage',
  'public_safety',
] as const;

/** Union of the 7 curated offline fallback categories. */
export type FallbackCategory = (typeof FALLBACK_CATEGORIES)[number];

/** Bilingual curated emergency checklist entry with official source metadata. */
export interface FallbackGuide {
  category: FallbackCategory;
  label: Record<Language, string>;
  sourceName: Record<Language, string>;
  sourceUrl: string;
  lastVerified: string;
  actionPlan: Record<Language, ActionPlan>;
}

/** Curated, zero-AI emergency checklists aligned with official Indian portals. */
export const FALLBACK_GUIDES: Record<FallbackCategory, FallbackGuide> = {
  flood: {
    category: 'flood',
    label: { en: 'Flood', hi: 'बाढ़' },
    sourceName: { en: 'NDMA Flood Guidelines', hi: 'NDMA बाढ़ दिशानिर्देश' },
    sourceUrl: 'https://ndma.gov.in/',
    lastVerified: '2026-12-13',
    actionPlan: {
      en: {
        immediateActions: [
          'Call 112 now if anyone is trapped or in rising water',
          'Move to higher ground or an upper floor',
        ],
        nextSteps: [
          'Switch off main electricity and gas if safe to reach',
          'Keep phone charged and emergency documents dry',
        ],
        doNot: [
          'Do not walk, swim, or drive through moving floodwater',
          'Do not touch fallen wires',
        ],
        escalationTriggers: ['Water rising rapidly indoors', 'Someone swept away or injured'],
      },
      hi: {
        immediateActions: [
          'यदि कोई फंसा है या पानी बढ़ रहा है तो अभी 112 पर कॉल करें',
          'ऊंचे स्थान या ऊपरी मंजिल पर जाएं',
        ],
        nextSteps: ['सुरक्षित हो तो मुख्य बिजली और गैस बंद करें', 'फोन चार्ज रखें और जरूरी कागज सूखे रखें'],
        doNot: ['बहते पानी में पैदल न चलें या वाहन न चलाएं', 'गिरे हुए बिजली के तार न छुएं'],
        escalationTriggers: ['घर के अंदर पानी तेजी से बढ़ रहा हो', 'कोई बह गया हो या घायल हो'],
      },
    },
  },
  accident: {
    category: 'accident',
    label: { en: 'Road Accident', hi: 'सड़क दुर्घटना' },
    sourceName: { en: 'MoRTH Road Safety Guidance', hi: 'MoRTH सड़क सुरक्षा दिशानिर्देश' },
    sourceUrl: 'https://morth.nic.in/',
    lastVerified: '2026-12-13',
    actionPlan: {
      en: {
        immediateActions: [
          'Call 112 now with landmark and injury count',
          'Keep yourself and others out of active traffic lanes',
        ],
        nextSteps: [
          'Warn oncoming vehicles from a safe spot',
          'Apply gentle pressure to heavy bleeding using clean cloth',
        ],
        doNot: ['Do not move an injured person unless there is fire or traffic danger'],
        escalationTriggers: ['Person is unconscious or not breathing', 'Fuel leak or vehicle fire'],
      },
      hi: {
        immediateActions: [
          'पहचान और घायलों की संख्या के साथ अभी 112 पर कॉल करें',
          'खुद को और अन्य लोगों को चलते ट्रैफिक से सुरक्षित दूरी पर रखें',
        ],
        nextSteps: [
          'सुरक्षित स्थान से आने वाले वाहनों को चेतावनी दें',
          'तेज रक्तस्राव पर साफ कपड़े से हल्का दबाव डालें',
        ],
        doNot: ['आग या ट्रैफिक के खतरे के बिना घायल व्यक्ति को न हिलाएं'],
        escalationTriggers: ['व्यक्ति बेहोश हो या सांस न ले रहा हो', 'ईंधन रिसाव या आग दिखे'],
      },
    },
  },
  medical: {
    category: 'medical',
    label: { en: 'Medical', hi: 'चिकित्सा आपातकाल' },
    sourceName: { en: 'MoHFW First-Response Guidance', hi: 'MoHFW प्राथमिक सहायता मार्गदर्शन' },
    sourceUrl: 'https://www.mohfw.gov.in/',
    lastVerified: '2026-12-13',
    actionPlan: {
      en: {
        immediateActions: [
          'Call 112 now for ambulance and medical help',
          'Keep the person calm, seated or lying safely',
        ],
        nextSteps: [
          'Note symptom start time and known medicines for responders',
          'Turn gently on side if drowsy or vomiting',
        ],
        doNot: ['Do not give food or water to an unconscious or choking person'],
        escalationTriggers: ['Chest pain, trouble breathing, or loss of consciousness'],
      },
      hi: {
        immediateActions: [
          'एम्बुलेंस और चिकित्सा सहायता के लिए अभी 112 पर कॉल करें',
          'व्यक्ति को शांत रखें और सुरक्षित बैठाएं या लिटाएं',
        ],
        nextSteps: [
          'बचाव दल के लिए लक्षण का समय और दवाइयों की जानकारी नोट करें',
          'उल्टी या बेहोशी में धीरे से करवट दिलाएं',
        ],
        doNot: ['बेहोश या सांस में तकलीफ वाले व्यक्ति को पानी या भोजन न दें'],
        escalationTriggers: ['सीने में दर्द, सांस लेने में कठिनाई या बेहोशी'],
      },
    },
  },
  missing_person: {
    category: 'missing_person',
    label: { en: 'Missing Person', hi: 'लापता व्यक्ति' },
    sourceName: { en: 'WCD & ERSS 112 Missing Guidance', hi: 'WCD और 112 लापता सहायता' },
    sourceUrl: 'https://wcd.nic.in/',
    lastVerified: '2026-12-13',
    actionPlan: {
      en: {
        immediateActions: [
          'Call 112 now to alert local police immediately',
          'Note exact last-seen location, time, clothing, and a photo',
        ],
        nextSteps: [
          'Check nearby security desks, announcements, or transport hubs',
          'Keep one person at the last-seen point',
        ],
        doNot: ['Do not wait 24 hours before reporting a missing child or vulnerable person'],
        escalationTriggers: ['Missing child, elderly person, or suspected abduction'],
      },
      hi: {
        immediateActions: [
          'स्थानीय पुलिस को तुरंत सूचित करने के लिए अभी 112 पर कॉल करें',
          'अंतिम बार दिखने का स्थान, समय, कपड़े और फोटो तैयार रखें',
        ],
        nextSteps: [
          'नज़दीकी सुरक्षा डेस्क या स्टेशन पर पूछताछ करें',
          'चार्ज फोन के साथ एक व्यक्ति अंतिम स्थान पर रुके',
        ],
        doNot: ['लापता बच्चे या असहाय व्यक्ति की रिपोर्ट के लिए 24 घंटे इंतजार न करें'],
        escalationTriggers: ['लापता बच्चा, बुजुर्ग या अपहरण की आशंका'],
      },
    },
  },
  ...EXTRA_FALLBACK_GUIDES,
};

/** Maps any `IncidentCategory` to one of the 7 curated offline fallback guides. */
export function normalizeFallbackCategory(category: string): FallbackCategory {
  return (FALLBACK_CATEGORIES as readonly string[]).includes(category)
    ? (category as FallbackCategory)
    : 'public_safety';
}
