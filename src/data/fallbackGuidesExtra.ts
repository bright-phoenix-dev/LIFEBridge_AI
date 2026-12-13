import type { FallbackGuide } from './fallbackGuides.js';

/** Extra curated offline guides (fire, food shortage, public safety). */
export const EXTRA_FALLBACK_GUIDES: Pick<
  Record<'fire' | 'food_shortage' | 'public_safety', FallbackGuide>,
  'fire' | 'food_shortage' | 'public_safety'
> = {
  fire: {
    category: 'fire',
    label: { en: 'Fire', hi: 'आग' },
    sourceName: { en: 'NDMA Fire Safety Guidelines', hi: 'NDMA अग्नि सुरक्षा दिशानिर्देश' },
    sourceUrl: 'https://ndma.gov.in/',
    lastVerified: '2026-12-13',
    actionPlan: {
      en: {
        immediateActions: [
          'Call 112 now and alert everyone nearby to evacuate',
          'Leave via stairs immediately and stay low under smoke',
        ],
        nextSteps: [
          'Close doors behind you if safe to slow smoke spread',
          'Meet outside and keep access clear for fire engines',
        ],
        doNot: ['Do not use elevators', 'Do not throw water on electrical or oil/gas fires'],
        escalationTriggers: [
          'People trapped indoors',
          'Smoke blocking exits or gas cylinder nearby',
        ],
      },
      hi: {
        immediateActions: [
          'अभी 112 पर कॉल करें और आसपास के सभी लोगों को बाहर निकलने की चेतावनी दें',
          'तुरंत सीढ़ियों से बाहर निकलें और धुएं में नीचे झुककर चलें',
        ],
        nextSteps: ['सुरक्षित हो तो धुआं रोकने के लिए दरवाजे बंद करें', 'इमारत से दूर खुले स्थान पर मिलें'],
        doNot: ['लिफ्ट का उपयोग न करें', 'बिजली या गैस/तेल की आग पर पानी न डालें'],
        escalationTriggers: ['लोग अंदर फंसे हों', 'धुएं से बाहर निकलने का रास्ता बंद हो'],
      },
    },
  },
  food_shortage: {
    category: 'food_shortage',
    label: { en: 'Food Shortage', hi: 'भोजन और पानी की कमी' },
    sourceName: { en: 'NDMA Relief & Disaster Coordination', hi: 'NDMA राहत और आपदा समन्वय' },
    sourceUrl: 'https://ndma.gov.in/',
    lastVerified: '2026-12-13',
    actionPlan: {
      en: {
        immediateActions: [
          'Call 112 if anyone is severely ill, dehydrated, or stranded',
          'Count affected people, infants, and water needs',
        ],
        nextSteps: [
          'Contact district disaster relief via the NDMA portal',
          'Boil or purify questionable drinking water if safe',
        ],
        doNot: ['Do not drink floodwater or unverified stagnant water'],
        escalationTriggers: ['Signs of severe dehydration, infant distress, or medical emergency'],
      },
      hi: {
        immediateActions: [
          'यदि कोई गंभीर रूप से बीमार, निर्जलित या फंसा है तो 112 पर कॉल करें',
          'प्रभावित लोगों, छोटे बच्चों और पानी की जरूरत गिनें',
        ],
        nextSteps: [
          'NDMA पोर्टल से जिला आपदा राहत अधिकारी से संपर्क करें',
          'सुरक्षित हो तो पानी उबालकर या छानकर ही पिएं',
        ],
        doNot: ['बाढ़ का पानी या रुका हुआ गंदा पानी न पिएं'],
        escalationTriggers: ['गंभीर निर्जलीकरण, शिशु की बिगड़ती स्थिति या मेडिकल आपातकाल'],
      },
    },
  },
  public_safety: {
    category: 'public_safety',
    label: { en: 'Public Safety', hi: 'जन सुरक्षा' },
    sourceName: { en: 'ERSS 112 Public Safety Guidance', hi: 'ERSS 112 जन सुरक्षा मार्गदर्शन' },
    sourceUrl: 'https://112.gov.in/',
    lastVerified: '2026-12-13',
    actionPlan: {
      en: {
        immediateActions: [
          'Call 112 now if there is any active threat, violence, or live hazard',
          'Move to a well-lit or secure indoor place',
        ],
        nextSteps: [
          'Share your coarse location with a trusted contact',
          'Stay clear of fallen wires or unstable structures',
        ],
        doNot: ['Do not confront armed individuals or touch exposed electrical lines'],
        escalationTriggers: ['Immediate physical threat, weapon seen, or ongoing assault'],
      },
      hi: {
        immediateActions: [
          'यदि कोई सक्रिय खतरा या हिंसा है तो अभी 112 पर कॉल करें',
          'रोशनी वाले या सुरक्षित स्थान पर जाएं',
        ],
        nextSteps: ['विश्वसनीय संपर्क को अनुमानित स्थान बताएं', 'गिरे तारों या कमजोर ढांचों से दूर रहें'],
        doNot: ['खतरनाक व्यक्ति से न उलझें और खुले बिजली के तार न छुएं'],
        escalationTriggers: ['तुरंत शारीरिक खतरा, हथियार दिखना या हमला जारी रहना'],
      },
    },
  },
};
