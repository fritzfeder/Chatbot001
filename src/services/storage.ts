import {ApiConfig, ChatMessage, LanguageId, LearningProfile} from '../types';

const KEYS = {
  API_CONFIG: 'parlo_api_config_v1',
  PROFILE: 'parlo_profile_v1',
  CHATS: 'parlo_chats_v1',
};

export const DEFAULT_API_CONFIG: ApiConfig = {
  geminiKey: '',
  googleSpeechKey: '',
  azureSpeechKey: '',
  azureRegion: 'westeurope',
  ttsEngine: 'auto',
  sttEngine: 'auto',
  geminiStatus: {
    status: 'red',
    label: 'Key fehlt',
    detail: 'Bitte Google Gemini API-Key eingeben und testen.',
  },
  googleStatus: {
    status: 'yellow',
    label: 'Optional',
    detail: 'Ohne Key wird für Englisch/Polnisch der iPad-Standard genutzt.',
  },
  azureStatus: {
    status: 'yellow',
    label: 'Optional',
    detail: 'Empfohlen für echte Tansania-Swahili-Stimmen (Rehema / Daudi).',
  },
};

export const DEFAULT_PROFILE: LearningProfile = {
  language: 'sw-TZ',
  level: 'A2',
  scenario: 'free',
  speechRate: 0.9,
  autoSpeak: true,
  showTips: true,
  voiceGender: 'female',
  darkMode: false,
};

export function loadApiConfig(): ApiConfig {
  try {
    const raw = localStorage.getItem(KEYS.API_CONFIG);
    if (!raw) return DEFAULT_API_CONFIG;
    const parsed = JSON.parse(raw) as Partial<ApiConfig>;
    return {
      ...DEFAULT_API_CONFIG,
      ...parsed,
      geminiStatus: parsed.geminiStatus ?? DEFAULT_API_CONFIG.geminiStatus,
      googleStatus: parsed.googleStatus ?? DEFAULT_API_CONFIG.googleStatus,
      azureStatus: parsed.azureStatus ?? DEFAULT_API_CONFIG.azureStatus,
    };
  } catch {
    return DEFAULT_API_CONFIG;
  }
}

export function saveApiConfig(config: ApiConfig): void {
  try {
    localStorage.setItem(KEYS.API_CONFIG, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadProfile(): LearningProfile {
  try {
    const raw = localStorage.getItem(KEYS.PROFILE);
    if (!raw) return DEFAULT_PROFILE;
    return {...DEFAULT_PROFILE, ...(JSON.parse(raw) as Partial<LearningProfile>)};
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function saveProfile(profile: LearningProfile): void {
  try {
    localStorage.setItem(KEYS.PROFILE, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadChats(): Partial<Record<LanguageId, ChatMessage[]>> {
  try {
    const raw = localStorage.getItem(KEYS.CHATS);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<Record<LanguageId, ChatMessage[]>>;
  } catch {
    return {};
  }
}

export function saveChats(chats: Partial<Record<LanguageId, ChatMessage[]>>): void {
  try {
    localStorage.setItem(KEYS.CHATS, JSON.stringify(chats));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function clearStoredKeys(): ApiConfig {
  const cleared: ApiConfig = {
    ...DEFAULT_API_CONFIG,
  };
  saveApiConfig(cleared);
  return cleared;
}
