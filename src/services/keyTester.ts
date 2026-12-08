import {LANGUAGES} from '../constants/languages';
import {ApiConfig, KeyTestResult, LanguageId, TrafficLightColor} from '../types';

export interface EffectiveLights {
  text: {color: TrafficLightColor; title: string; label: string; detail: string};
  tts: {color: TrafficLightColor; title: string; label: string; detail: string; activeEngine: 'azure' | 'google' | 'browser' | 'none'};
  stt: {color: TrafficLightColor; title: string; label: string; detail: string; activeEngine: 'azure' | 'google' | 'browser' | 'gemini-audio' | 'none'};
}

export async function testGeminiKey(rawKey: string): Promise<KeyTestResult> {
  const key = rawKey.trim();
  if (!key) {
    return {
      status: 'red',
      label: 'Key fehlt',
      detail: 'Bitte einen Google Gemini API-Key eintragen.',
    };
  }

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-4-hydrogen:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          contents: [{role: 'user', parts: [{text: 'Reply with OK'}]}],
        }),
      }
    );

    if (response.ok) {
      return {
        status: 'green',
        label: 'Verbunden',
        detail: 'Gemini-Texterstellung ist einsatzbereit.',
        testedAt: new Date().toLocaleTimeString('de-DE', {hour: '2-digit', minute: '2-digit'}),
      };
    }

    const errBody = await response.json().catch(() => null);
    const msg = errBody?.error?.message || `HTTP ${response.status}`;

    if (response.status === 429) {
      return {
        status: 'yellow',
        label: 'Limit erreicht',
        detail: 'Key erkannt, aber Kontingent aktuell erschöpft (429).',
        testedAt: new Date().toLocaleTimeString('de-DE', {hour: '2-digit', minute: '2-digit'}),
      };
    }

    return {
      status: 'red',
      label: 'Ungültig',
      detail: `Prüfung fehlgeschlagen: ${msg}`,
      testedAt: new Date().toLocaleTimeString('de-DE', {hour: '2-digit', minute: '2-digit'}),
    };
  } catch {
    return {
      status: 'red',
      label: 'Netzwerkfehler',
      detail: 'Verbindung zu Google Gemini aktuell nicht möglich.',
    };
  }
}

export async function testGoogleSpeechKey(rawKey: string): Promise<KeyTestResult> {
  const key = rawKey.trim();
  if (!key) {
    return {
      status: 'yellow',
      label: 'Optional',
      detail: 'Kein Google-Speech-Key hinterlegt. iPad-Standard oder Azure wird genutzt.',
    };
  }

  try {
    const response = await fetch(
      `https://texttospeech.googleapis.com/v1/voices?key=${encodeURIComponent(key)}`
    );
    if (response.ok) {
      return {
        status: 'green',
        label: 'Verbunden',
        detail: 'Google Cloud TTS & STT sind einsatzbereit.',
        testedAt: new Date().toLocaleTimeString('de-DE', {hour: '2-digit', minute: '2-digit'}),
      };
    }
    const errBody = await response.json().catch(() => null);
    const msg = errBody?.error?.message || `HTTP ${response.status}`;
    return {
      status: 'red',
      label: 'Fehler',
      detail: `Google Speech abgelehnt: ${msg}`,
      testedAt: new Date().toLocaleTimeString('de-DE', {hour: '2-digit', minute: '2-digit'}),
    };
  } catch {
    return {
      status: 'red',
      label: 'Netzwerkfehler',
      detail: 'Google Speech API nicht erreichbar.',
    };
  }
}

export async function testAzureSpeechKey(rawKey: string, rawRegion: string): Promise<KeyTestResult> {
  const key = rawKey.trim();
  const region = rawRegion.trim().toLowerCase();

  if (!key) {
    return {
      status: 'yellow',
      label: 'Optional',
      detail: 'Kein Azure-Key hinterlegt. Für Tansania-Swahili (Rehema / Daudi) empfohlen.',
    };
  }

  if (!region) {
    return {
      status: 'red',
      label: 'Region fehlt',
      detail: 'Bitte Azure-Region angeben (z. B. westeurope oder germanywestcentral).',
    };
  }

  try {
    const response = await fetch(
      `https://${encodeURIComponent(region)}.tts.speech.microsoft.com/cognitiveservices/voices/list`,
      {
        method: 'GET',
        headers: {
          'Ocp-Apim-Subscription-Key': key,
        },
      }
    );

    if (response.ok) {
      return {
        status: 'green',
        label: 'Verbunden',
        detail: `Azure Speech (${region}) bereit inkl. Tansania-Swahili.`,
        testedAt: new Date().toLocaleTimeString('de-DE', {hour: '2-digit', minute: '2-digit'}),
      };
    }

    return {
      status: 'red',
      label: 'Ungültig',
      detail: `Azure lehnte Key oder Region "${region}" ab (HTTP ${response.status}).`,
      testedAt: new Date().toLocaleTimeString('de-DE', {hour: '2-digit', minute: '2-digit'}),
    };
  } catch {
    return {
      status: 'red',
      label: 'Netzwerkfehler',
      detail: 'Azure Speech Endpoint nicht erreichbar (Region prüfen).',
    };
  }
}

export function resolveEffectiveLights(
  config: ApiConfig,
  languageId: LanguageId,
  hasBrowserTtsVoice: boolean,
  hasBrowserStt: boolean
): EffectiveLights {
  const lang = LANGUAGES[languageId];

  // 1. Text light (Gemini)
  const text = config.geminiKey.trim()
    ? {
        color: config.geminiStatus.status,
        title: 'Text-KI',
        label: config.geminiStatus.label,
        detail: config.geminiStatus.detail,
      }
    : {
        color: 'red' as TrafficLightColor,
        title: 'Text-KI',
        label: 'Key fehlt',
        detail: 'Gemini API-Key erforderlich, um Antworten zu erstellen.',
      };

  // 2. TTS light
  const azureReady = Boolean(config.azureSpeechKey.trim() && config.azureRegion.trim()) && config.azureStatus.status !== 'red';
  const googleReady = Boolean(config.googleSpeechKey.trim()) && config.googleStatus.status !== 'red';

  let tts: EffectiveLights['tts'];
  const preferredTts = config.ttsEngine;

  if ((preferredTts === 'azure' || preferredTts === 'auto') && azureReady) {
    tts = {
      color: 'green',
      title: 'Hören',
      label: 'Azure Neural',
      detail:
        languageId === 'sw-TZ'
          ? 'Tansania-Stimmen aktiv (Rehema / Daudi).'
          : `Azure Neural-Stimme für ${lang.nameDe} aktiv.`,
      activeEngine: 'azure',
    };
  } else if ((preferredTts === 'google' || (preferredTts === 'auto' && !azureReady)) && googleReady) {
    tts = {
      color: languageId === 'sw-TZ' ? 'yellow' : 'green',
      title: 'Hören',
      label: languageId === 'sw-TZ' ? 'Google (sw-KE)' : 'Google Cloud',
      detail:
        languageId === 'sw-TZ'
          ? 'Google TTS nutzt für Swahili sw-KE. Für sw-TZ ist Azure noch passender.'
          : `Google Cloud Stimme für ${lang.nameDe} aktiv.`,
      activeEngine: 'google',
    };
  } else if (preferredTts === 'azure' && !azureReady) {
    tts = {
      color: 'red',
      title: 'Hören',
      label: 'Azure fehlt',
      detail: 'Azure ausgewählt, aber Key/Region fehlen oder sind ungültig.',
      activeEngine: 'none',
    };
  } else if (preferredTts === 'google' && !googleReady) {
    tts = {
      color: 'red',
      title: 'Hören',
      label: 'Google fehlt',
      detail: 'Google Speech ausgewählt, aber Key fehlt oder ist ungültig.',
      activeEngine: 'none',
    };
  } else if (languageId === 'sw-TZ' && !hasBrowserTtsVoice) {
    tts = {
      color: 'red',
      title: 'Hören',
      label: 'Keine sw-TZ-Stimme',
      detail: 'iPadOS hat keine Swahili-Stimme. Bitte Azure (empfohlen) oder Google Speech eintragen.',
      activeEngine: 'none',
    };
  } else {
    tts = {
      color: hasBrowserTtsVoice ? 'yellow' : 'yellow',
      title: 'Hören',
      label: 'iPad-Standard',
      detail: `Kostenlose Gerätestimme für ${lang.nameDe} aktiv.`,
      activeEngine: 'browser',
    };
  }

  // 3. STT light
  let stt: EffectiveLights['stt'];
  const preferredStt = config.sttEngine;

  if ((preferredStt === 'azure' || preferredStt === 'auto') && azureReady) {
    stt = {
      color: 'green',
      title: 'Sprechen',
      label: 'Azure STT',
      detail: `Präzise Spracherkennung für ${lang.nameDe} aktiv.`,
      activeEngine: 'azure',
    };
  } else if ((preferredStt === 'google' || (preferredStt === 'auto' && !azureReady)) && googleReady) {
    stt = {
      color: 'green',
      title: 'Sprechen',
      label: 'Google STT',
      detail: `Google Spracherkennung (${lang.googleSttCode}) aktiv.`,
      activeEngine: 'google',
    };
  } else if (preferredStt === 'gemini-audio') {
    stt = config.geminiKey.trim()
      ? {
          color: 'yellow',
          title: 'Sprechen',
          label: 'Gemini Audio',
          detail: 'Sprachaufnahme wird direkt von Gemini transkribiert.',
          activeEngine: 'gemini-audio',
        }
      : {
          color: 'red',
          title: 'Sprechen',
          label: 'Gemini fehlt',
          detail: 'Für Gemini Audio bitte Gemini API-Key hinterlegen.',
          activeEngine: 'none',
        };
  } else if (preferredStt === 'azure' && !azureReady) {
    stt = {
      color: 'red',
      title: 'Sprechen',
      label: 'Azure fehlt',
      detail: 'Azure STT gewählt, aber Key oder Region fehlen.',
      activeEngine: 'none',
    };
  } else if (preferredStt === 'google' && !googleReady) {
    stt = {
      color: 'red',
      title: 'Sprechen',
      label: 'Google fehlt',
      detail: 'Google STT gewählt, aber Key fehlt.',
      activeEngine: 'none',
    };
  } else if (languageId === 'sw-TZ') {
    if (config.geminiKey.trim()) {
      stt = {
        color: 'yellow',
        title: 'Sprechen',
        label: 'Gemini Audio',
        detail: 'iPad-Diktat fehlt für Swahili – Mikrofon nutzt automatisch Gemini Audio.',
        activeEngine: 'gemini-audio',
      };
    } else {
      stt = {
        color: 'red',
        title: 'Sprechen',
        label: 'Key fehlt',
        detail: 'Für Swahili-Spracheingabe Gemini-, Azure- oder Google-Key eintragen.',
        activeEngine: 'none',
      };
    }
  } else if (hasBrowserStt) {
    stt = {
      color: 'yellow',
      title: 'Sprechen',
      label: 'iPad-Diktat',
      detail: `Kostenlose Browser-Spracherkennung für ${lang.nameDe} aktiv.`,
      activeEngine: 'browser',
    };
  } else if (config.geminiKey.trim()) {
    stt = {
      color: 'yellow',
      title: 'Sprechen',
      label: 'Gemini Audio',
      detail: 'Browser-Diktat nicht verfügbar – Mikrofon nutzt Gemini Audio.',
      activeEngine: 'gemini-audio',
    };
  } else {
    stt = {
      color: 'red',
      title: 'Sprechen',
      label: 'Nicht bereit',
      detail: 'Weder Browser-Diktat noch API-Key verfügbar.',
      activeEngine: 'none',
    };
  }

  return {text, tts, stt};
}
