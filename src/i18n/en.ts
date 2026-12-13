/** English UI strings written in plain, low-reading-level language. */
export const en = {
  appName: 'Sahayak',
  emergencyDisclaimer: 'If anyone is in immediate danger, call emergency services first.',
  call112: 'Call 112 now',
  languageToggleLabel: 'Switch language to Hindi',
  languageToggleShort: 'हिन्दी',
  formHeading: 'Tell us what happened',
  formIntro:
    'Type what you see, add up to 3 photos, or record a short voice note. You only need one of these.',
  textLabel: 'What is happening? (English, Hindi, or Hinglish)',
  textPlaceholder: 'Example: Water is rising near the bridge, 4 people are stuck...',
  textCount: '{count} / 4000',
  photosLabel: 'Photos or screenshots (optional, up to 3)',
  photosButton: 'Add photos',
  removePhoto: 'Remove photo {index}',
  processingPhotos: 'Shrinking photos and removing hidden location data...',
  voiceLabel: 'Voice note (optional, max 60 seconds)',
  startRecording: 'Start recording',
  stopRecording: 'Stop recording',
  reRecord: 'Record again',
  deleteRecording: 'Delete recording',
  recordingStatus: 'Recording: {seconds}s / 60s',
  recordedReady: 'Voice note saved ({seconds}s).',
  locationHeading: 'Where is this? (optional)',
  locationInputLabel: 'Area, town, or landmark',
  locationPlaceholder: 'Example: Alkapuri, Vadodara',
  useCoarseLocation: 'Use rough location',
  gettingLocation: 'Getting rough location...',
  clearLocation: 'Remove location',
  coarseCoordsLabel: 'Rough area added: {lat}, {lng} (about 1 km accuracy)',
  privacyTitle: 'What gets sent',
  privacyBody:
    'We only send your message, smaller copies of your photos (with camera and GPS tags removed), and your voice note. We never keep your original photos. Your location is not shared unless you type it or tap "Use rough location".',
  submitButton: 'Analyze report',
  submitting: 'Preparing report...',
  errors: {
    emptyReport: 'Please write a message, add a photo, or record a voice note.',
    tooManyImages: 'You can add up to 3 photos only.',
    invalidImageType: 'Use JPG, PNG, or WebP photos only.',
    imageTooLarge: 'Photo is too large (max 10 MB before shrinking).',
    imageUnreadable: 'Could not read this photo. Please try another one.',
    micDenied: 'Microphone permission was blocked. You can type your report instead.',
    micUnsupported: 'Voice recording is not supported in this browser.',
    locationDenied: 'Location permission was blocked. You can type the area name instead.',
    locationUnsupported: 'Location is not supported in this browser.',
  },
} as const;

type WidenStrings<T> = {
  readonly [K in keyof T]: T[K] extends string ? string : WidenStrings<T[K]>;
};

/** Translation dictionary shape. */
export type TranslationDict = WidenStrings<typeof en>;
