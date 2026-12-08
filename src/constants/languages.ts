import {CefrLevel, LanguageId, ScenarioId} from '../types';

export interface LanguageConfig {
  id: LanguageId;
  shortLabel: string;
  nameDe: string;
  nativeName: string;
  regionHint: string;
  isPrimary: boolean;
  browserTtsLikelyOnIpad: boolean;
  browserSttLikelyOnIpad: boolean;
  azureVoices: {
    female: string;
    male: string;
  };
  googleTts: {
    languageCode: string;
    femaleVoice: string;
    maleVoice: string;
    note?: string;
  };
  googleSttCode: string;
  azureSttCode: string;
  promptDialectInstruction: string;
  starterGreeting: {
    text: string;
    translationDe: string;
    suggestions: Array<{text: string; germanHint: string}>;
  };
}

export const LANGUAGES: Record<LanguageId, LanguageConfig> = {
  'pl-PL': {
    id: 'pl-PL',
    shortLabel: 'Polnisch',
    nameDe: 'Polnisch',
    nativeName: 'Polski',
    regionHint: 'Polen',
    isPrimary: true,
    browserTtsLikelyOnIpad: true,
    browserSttLikelyOnIpad: true,
    azureVoices: {
      female: 'pl-PL-ZofiaNeural',
      male: 'pl-PL-MarekNeural',
    },
    googleTts: {
      languageCode: 'pl-PL',
      femaleVoice: 'pl-PL-Wavenet-A',
      maleVoice: 'pl-PL-Wavenet-B',
    },
    googleSttCode: 'pl-PL',
    azureSttCode: 'pl-PL',
    promptDialectInstruction:
      'Sprich natürliches, freundliches Alltags-Polnisch (Polska). Achte auf korrekte polnische Schreibweise mit Sonderzeichen.',
    starterGreeting: {
      text: 'Cześć! Miło Cię widzieć. O czym masz dziś ochotę spokojnie porozmawiać po polsku?',
      translationDe: 'Hallo! Schön, dich zu sehen. Worüber möchtest du heute entspannt auf Polnisch plaudern?',
      suggestions: [
        {text: 'Cześć! Dziś mam spokojny dzień.', germanHint: 'Hallo! Heute habe ich einen ruhigen Tag.'},
        {text: 'Chcę poćwiczyć zamawianie kawy.', germanHint: 'Ich möchte Kaffee bestellen üben.'},
        {text: 'Opowiesz mi coś o swoim dniu?', germanHint: 'Erzählst du mir etwas über deinen Tag?'},
      ],
    },
  },
  'en-GB': {
    id: 'en-GB',
    shortLabel: 'Englisch',
    nameDe: 'Englisch (UK)',
    nativeName: 'English',
    regionHint: 'Großbritannien',
    isPrimary: true,
    browserTtsLikelyOnIpad: true,
    browserSttLikelyOnIpad: true,
    azureVoices: {
      female: 'en-GB-SoniaNeural',
      male: 'en-GB-RyanNeural',
    },
    googleTts: {
      languageCode: 'en-GB',
      femaleVoice: 'en-GB-Neural2-A',
      maleVoice: 'en-GB-Neural2-B',
    },
    googleSttCode: 'en-GB',
    azureSttCode: 'en-GB',
    promptDialectInstruction:
      'Speak natural, warm everyday British English. Keep sentences approachable and conversational.',
    starterGreeting: {
      text: 'Hello there! No rush at all today. What would you like to chat about in English?',
      translationDe: 'Hallo! Heute ganz ohne Eile. Worüber möchtest du dich auf Englisch unterhalten?',
      suggestions: [
        {text: 'Hello! I would like to practise everyday small talk.', germanHint: 'Hallo! Ich möchte Alltags-Smalltalk üben.'},
        {text: 'Let us pretend we are at a cosy café.', germanHint: 'Tun wir so, als wären wir in einem gemütlichen Café.'},
        {text: 'How is the weather where you are?', germanHint: 'Wie ist das Wetter bei dir?'},
      ],
    },
  },
  'sw-TZ': {
    id: 'sw-TZ',
    shortLabel: 'Swahili (TZ)',
    nameDe: 'Swahili (Tansania)',
    nativeName: 'Kiswahili',
    regionHint: 'Tansania',
    isPrimary: true,
    browserTtsLikelyOnIpad: false,
    browserSttLikelyOnIpad: false,
    azureVoices: {
      female: 'sw-TZ-RehemaNeural',
      male: 'sw-TZ-DaudiNeural',
    },
    googleTts: {
      languageCode: 'sw-KE',
      femaleVoice: 'sw-KE-Standard-A',
      maleVoice: 'sw-KE-Standard-B',
      note: 'Google Cloud TTS bietet Swahili-Stimmen aktuell unter sw-KE an; für echtes tansanisches Kiswahili (Rehema / Daudi) eignet sich Azure Speech am besten.',
    },
    googleSttCode: 'sw-TZ',
    azureSttCode: 'sw-TZ',
    promptDialectInstruction:
      'Sprich natürliches, höfliches tansanisches Standard-Kiswahili (Kiswahili sanifu cha Tanzania, wie in Daressalam, Arusha oder auf Sansibar gesprochen). Vermeide ausdrücklich kenianischen Sheng-Slang.',
    starterGreeting: {
      text: 'Habari yako! Karibu sana. Leo tuongee Kiswahili cha Tanzania polepole na kwa utulivu. Ungependa tuzungumzie nini?',
      translationDe:
        'Wie geht es dir! Herzlich willkommen. Lass uns heute langsam und entspannt tansanisches Swahili sprechen. Worüber möchtest du reden?',
      suggestions: [
        {text: 'Nzuri sana, asante! Na wewe je?', germanHint: 'Sehr gut, danke! Und wie geht es dir?'},
        {text: 'Ninajifunza Kiswahili polepole.', germanHint: 'Ich lerne langsam Swahili.'},
        {text: 'Tuongee kuhusu kununua matunda sokoni.', germanHint: 'Reden wir darüber, auf dem Markt Obst zu kaufen.'},
      ],
    },
  },
  'en-US': {
    id: 'en-US',
    shortLabel: 'Englisch (US)',
    nameDe: 'Englisch (US)',
    nativeName: 'English (US)',
    regionHint: 'USA',
    isPrimary: false,
    browserTtsLikelyOnIpad: true,
    browserSttLikelyOnIpad: true,
    azureVoices: {
      female: 'en-US-JennyNeural',
      male: 'en-US-GuyNeural',
    },
    googleTts: {
      languageCode: 'en-US',
      femaleVoice: 'en-US-Neural2-F',
      maleVoice: 'en-US-Neural2-D',
    },
    googleSttCode: 'en-US',
    azureSttCode: 'en-US',
    promptDialectInstruction: 'Speak relaxed, friendly everyday American English.',
    starterGreeting: {
      text: 'Hey! Take your time—what sounds fun to talk about in English today?',
      translationDe: 'Hey! Lass dir Zeit – worüber möchtest du heute auf Englisch sprechen?',
      suggestions: [
        {text: 'Hi! Tell me about a nice place to visit.', germanHint: 'Hi! Erzähl mir von einem schönen Reiseziel.'},
        {text: 'I want to practice ordering food.', germanHint: 'Ich möchte Essen bestellen üben.'},
      ],
    },
  },
  'es-ES': {
    id: 'es-ES',
    shortLabel: 'Spanisch',
    nameDe: 'Spanisch',
    nativeName: 'Español',
    regionHint: 'Spanien',
    isPrimary: false,
    browserTtsLikelyOnIpad: true,
    browserSttLikelyOnIpad: true,
    azureVoices: {
      female: 'es-ES-ElviraNeural',
      male: 'es-ES-AlvaroNeural',
    },
    googleTts: {
      languageCode: 'es-ES',
      femaleVoice: 'es-ES-Neural2-A',
      maleVoice: 'es-ES-Neural2-B',
    },
    googleSttCode: 'es-ES',
    azureSttCode: 'es-ES',
    promptDialectInstruction: 'Habla un español natural, amable y cotidiano.',
    starterGreeting: {
      text: '¡Hola! Qué alegría hablar contigo. ¿De qué te apetece charlar hoy con calma?',
      translationDe: 'Hallo! Wie schön, mit dir zu sprechen. Worüber möchtest du heute in Ruhe plaudern?',
      suggestions: [
        {text: '¡Hola! Hoy quiero hablar de viajes.', germanHint: 'Hallo! Heute möchte ich über Reisen sprechen.'},
        {text: '¿Cómo estás hoy?', germanHint: 'Wie geht es dir heute?'},
      ],
    },
  },
  'fr-FR': {
    id: 'fr-FR',
    shortLabel: 'Französisch',
    nameDe: 'Französisch',
    nativeName: 'Français',
    regionHint: 'Frankreich',
    isPrimary: false,
    browserTtsLikelyOnIpad: true,
    browserSttLikelyOnIpad: true,
    azureVoices: {
      female: 'fr-FR-DeniseNeural',
      male: 'fr-FR-HenriNeural',
    },
    googleTts: {
      languageCode: 'fr-FR',
      femaleVoice: 'fr-FR-Neural2-A',
      maleVoice: 'fr-FR-Neural2-B',
    },
    googleSttCode: 'fr-FR',
    azureSttCode: 'fr-FR',
    promptDialectInstruction: 'Parle un français naturel, chaleureux et quotidien.',
    starterGreeting: {
      text: 'Bonjour ! Prends tout ton temps. De quoi as-tu envie de discuter aujourd’hui ?',
      translationDe: 'Hallo! Lass dir alle Zeit. Worüber möchtest du heute sprechen?',
      suggestions: [
        {text: 'Bonjour ! Parlons d’un bon café.', germanHint: 'Hallo! Sprechen wir über ein schönes Café.'},
        {text: 'Je veux pratiquer doucement.', germanHint: 'Ich möchte ganz in Ruhe üben.'},
      ],
    },
  },
  'it-IT': {
    id: 'it-IT',
    shortLabel: 'Italienisch',
    nameDe: 'Italienisch',
    nativeName: 'Italiano',
    regionHint: 'Italien',
    isPrimary: false,
    browserTtsLikelyOnIpad: true,
    browserSttLikelyOnIpad: true,
    azureVoices: {
      female: 'it-IT-ElsaNeural',
      male: 'it-IT-DiegoNeural',
    },
    googleTts: {
      languageCode: 'it-IT',
      femaleVoice: 'it-IT-Neural2-A',
      maleVoice: 'it-IT-Neural2-C',
    },
    googleSttCode: 'it-IT',
    azureSttCode: 'it-IT',
    promptDialectInstruction: 'Parla un italiano naturale, gentile e quotidiano.',
    starterGreeting: {
      text: 'Ciao! Che piacere sentirti. Di cosa ti va di chiacchierare oggi con calma?',
      translationDe: 'Hallo! Wie schön, von dir zu hören. Worüber möchtest du heute ganz entspannt plaudern?',
      suggestions: [
        {text: 'Ciao! Parliamo di cucina italiana.', germanHint: 'Hallo! Reden wir über italienisches Essen.'},
        {text: 'Come va oggi?', germanHint: 'Wie läuft es heute?'},
      ],
    },
  },
};

export const PRIMARY_LANGUAGE_IDS: LanguageId[] = ['pl-PL', 'en-GB', 'sw-TZ'];
export const ALL_LANGUAGE_IDS: LanguageId[] = [
  'pl-PL',
  'en-GB',
  'sw-TZ',
  'en-US',
  'es-ES',
  'fr-FR',
  'it-IT',
];

export const CEFR_LEVELS: Array<{id: CefrLevel; label: string; description: string}> = [
  {id: 'A1', label: 'A1 · Einstieg', description: 'Sehr kurze Sätze, einfache Alltagswörter'},
  {id: 'A2', label: 'A2 · Grundlagen', description: 'Vertraute Situationen, klares langsames Tempo'},
  {id: 'B1', label: 'B1 · Sicherer Alltag', description: 'Flüssige Gespräche über Alltag & Reisen'},
  {id: 'B2', label: 'B2 · Gewandt', description: 'Natürliche Redewendungen & Meinungen'},
  {id: 'C1', label: 'C1 · Sehr flüssig', description: 'Nuancierter Ausdruck & freie Themen'},
  {id: 'C2', label: 'C2 · Nahe Muttersprache', description: 'Idiomatisch & anspruchsvoll'},
];

export const SCENARIOS: Array<{id: ScenarioId; label: string; promptDe: string}> = [
  {
    id: 'free',
    label: 'Freies Gespräch',
    promptDe: 'Entspannte offene Unterhaltung über das, was den Lernenden gerade bewegt.',
  },
  {
    id: 'cafe_market',
    label: 'Café, Markt & Duka',
    promptDe: 'Gemütliche Alltagssituationen beim Bestellen im Café, auf dem Wochenmarkt oder im kleinen Laden (Duka).',
  },
  {
    id: 'travel_transport',
    label: 'Reise & Unterwegs',
    promptDe: 'Nach dem Weg fragen, Ticket kaufen, Hotel/Guesthouse oder entspanntes Gespräch unterwegs.',
  },
  {
    id: 'everyday_family',
    label: 'Alltag & Familie',
    promptDe: 'Über den Tag, Familie, Hobbys, Essen und kleine Erlebnisse plaudern.',
  },
  {
    id: 'smalltalk_friends',
    label: 'Begrüßung & Smalltalk',
    promptDe: 'Freundliches Kennenlernen, höfliche Begrüßungen und entspannter Smalltalk.',
  },
];
