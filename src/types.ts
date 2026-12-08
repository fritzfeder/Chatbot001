export type LanguageId = 'pl-PL' | 'en-GB' | 'en-US' | 'sw-TZ' | 'es-ES' | 'fr-FR' | 'it-IT';

export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export type ScenarioId =
  | 'free'
  | 'cafe_market'
  | 'travel_transport'
  | 'everyday_family'
  | 'smalltalk_friends';

export type TrafficLightColor = 'green' | 'yellow' | 'red';

export type TtsEngine = 'auto' | 'browser' | 'azure' | 'google';
export type SttEngine = 'auto' | 'browser' | 'azure' | 'google' | 'gemini-audio';

export interface KeyTestResult {
  status: TrafficLightColor;
  label: string;
  detail: string;
  testedAt?: string;
}

export interface ApiConfig {
  geminiKey: string;
  googleSpeechKey: string;
  azureSpeechKey: string;
  azureRegion: string;
  ttsEngine: TtsEngine;
  sttEngine: SttEngine;
  geminiStatus: KeyTestResult;
  googleStatus: KeyTestResult;
  azureStatus: KeyTestResult;
}

export interface LearningProfile {
  language: LanguageId;
  level: CefrLevel;
  scenario: ScenarioId;
  speechRate: number; // 0.75 to 1.15
  autoSpeak: boolean;
  showTips: boolean;
  voiceGender: 'female' | 'male';
  darkMode: boolean;
}

export interface GentleTip {
  originalFragment?: string;
  naturalAlternative: string;
  friendlyNote: string;
}

export interface ReplySuggestion {
  text: string;
  germanHint: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  translationDe?: string;
  gentleTip?: GentleTip | null;
  suggestions?: ReplySuggestion[];
  timestamp: string;
  language: LanguageId;
  inputSource?: 'text' | 'voice';
  isError?: boolean;
}

export interface DailyTokenBucket {
  inputTokens: number;
  outputTokens: number;
  requests: number;
}

export type TokenUsageStore = Record<string, DailyTokenBucket>;

export interface UsagePeriodSummary {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  requests: number;
  estimatedCostEur: number;
}

