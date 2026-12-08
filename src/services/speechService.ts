import {LANGUAGES} from '../constants/languages';
import {ApiConfig, LanguageId, LearningProfile} from '../types';
import {transcribeAudioWithGemini} from './geminiService';
import {resolveEffectiveLights} from './keyTester';

let activeAudioEl: HTMLAudioElement | null = null;
let activeAudioUrl: string | null = null;

export function stopAllSpeech(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  if (activeAudioEl) {
    activeAudioEl.pause();
    activeAudioEl.src = '';
    activeAudioEl = null;
  }
  if (activeAudioUrl) {
    URL.revokeObjectURL(activeAudioUrl);
    activeAudioUrl = null;
  }
}

export function hasBrowserTtsVoice(languageId: LanguageId): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) {
    // On first load before voiceschanged, trust platform expectation except sw-TZ
    return LANGUAGES[languageId].browserTtsLikelyOnIpad;
  }
  const prefix = languageId.split('-')[0].toLowerCase();
  return voices.some((v) => v.lang.toLowerCase().startsWith(prefix));
}

export function hasBrowserSpeechRecognition(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function playBlobAudio(blob: Blob): Promise<void> {
  return new Promise((resolve, reject) => {
    stopAllSpeech();
    const url = URL.createObjectURL(blob);
    activeAudioUrl = url;
    const audio = new Audio(url);
    activeAudioEl = audio;

    audio.onended = () => {
      stopAllSpeech();
      resolve();
    };
    audio.onerror = () => {
      stopAllSpeech();
      reject(new Error('Audio konnte auf diesem Gerät nicht abgespielt werden.'));
    };

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((err) => {
        stopAllSpeech();
        reject(
          new Error(
            err?.name === 'NotAllowedError'
              ? 'iPad Safari hat automatisches Abspielen blockiert – tippe kurz auf „Anhören“.'
              : 'Audiowiedergabe fehlgeschlagen.'
          )
        );
      });
    }
  });
}

async function speakWithAzure(
  text: string,
  config: ApiConfig,
  profile: LearningProfile,
  rateOverride?: number
): Promise<void> {
  const lang = LANGUAGES[profile.language];
  const voice = lang.azureVoices[profile.voiceGender];
  const rate = rateOverride ?? profile.speechRate;
  const ratePct = Math.round((rate - 1) * 100);
  const rateStr = `${ratePct >= 0 ? '+' : ''}${ratePct}%`;

  const ssml = `<speak version='1.0' xml:lang='${lang.azureSttCode}'><voice name='${voice}'><prosody rate='${rateStr}'>${escapeXml(text)}</prosody></voice></speak>`;

  const response = await fetch(
    `https://${encodeURIComponent(config.azureRegion.trim().toLowerCase())}.tts.speech.microsoft.com/cognitiveservices/v1`,
    {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': config.azureSpeechKey.trim(),
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
      },
      body: ssml,
    }
  );

  if (!response.ok) {
    throw new Error(`Azure Sprachausgabe fehlgeschlagen (HTTP ${response.status}).`);
  }

  const blob = await response.blob();
  await playBlobAudio(blob);
}

async function speakWithGoogle(
  text: string,
  config: ApiConfig,
  profile: LearningProfile,
  rateOverride?: number
): Promise<void> {
  const lang = LANGUAGES[profile.language];
  const rate = rateOverride ?? profile.speechRate;
  const voiceName =
    profile.voiceGender === 'female' ? lang.googleTts.femaleVoice : lang.googleTts.maleVoice;

  const response = await fetch(
    `https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(config.googleSpeechKey.trim())}`,
    {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        input: {text},
        voice: {
          languageCode: lang.googleTts.languageCode,
          name: voiceName,
        },
        audioConfig: {
          audioEncoding: 'MP3',
          speakingRate: rate,
        },
      }),
    }
  );

  if (!response.ok) {
    const errBody = await response.json().catch(() => null);
    throw new Error(errBody?.error?.message || `Google TTS Fehler (${response.status}).`);
  }

  const data = await response.json();
  const base64 = data?.audioContent;
  if (!base64) {
    throw new Error('Google TTS hat keine Audiodaten geliefert.');
  }

  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  await playBlobAudio(new Blob([bytes], {type: 'audio/mp3'}));
}

function speakWithBrowser(
  text: string,
  profile: LearningProfile,
  rateOverride?: number
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      reject(new Error('Dieser Browser unterstützt keine lokale Sprachausgabe.'));
      return;
    }

    stopAllSpeech();
    const utterance = new SpeechSynthesisUtterance(text);
    const langCode = profile.language;
    utterance.lang = langCode;
    utterance.rate = rateOverride ?? profile.speechRate;

    const voices = window.speechSynthesis.getVoices();
    const exact = voices.find((v) => v.lang.toLowerCase() === langCode.toLowerCase());
    const prefix = voices.find((v) =>
      v.lang.toLowerCase().startsWith(langCode.split('-')[0].toLowerCase())
    );
    if (exact || prefix) {
      utterance.voice = exact ?? prefix!;
    }

    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
    window.speechSynthesis.speak(utterance);
  });
}

export async function speakText(
  text: string,
  config: ApiConfig,
  profile: LearningProfile,
  rateOverride?: number
): Promise<void> {
  const effective = resolveEffectiveLights(
    config,
    profile.language,
    hasBrowserTtsVoice(profile.language),
    hasBrowserSpeechRecognition()
  );

  const engine = effective.tts.activeEngine;
  if (engine === 'azure') {
    await speakWithAzure(text, config, profile, rateOverride);
    return;
  }
  if (engine === 'google') {
    await speakWithGoogle(text, config, profile, rateOverride);
    return;
  }
  if (engine === 'browser') {
    await speakWithBrowser(text, profile, rateOverride);
    return;
  }

  throw new Error(effective.tts.detail);
}

// Convert any recorded browser Audio Blob (WebM / MP4 AAC on iPad Safari) into 16kHz Mono PCM WAV
async function blobToWav16kMono(blob: Blob): Promise<{wavBlob: Blob; base64Wav: string}> {
  const arrayBuffer = await blob.arrayBuffer();
  const AudioCtx = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const decoded = await ctx.decodeAudioData(arrayBuffer);
    const targetSampleRate = 16000;
    const frameCount = Math.max(1, Math.round(decoded.duration * targetSampleRate));
    const offlineCtx = new OfflineAudioContext(1, frameCount, targetSampleRate);
    const source = offlineCtx.createBufferSource();
    source.buffer = decoded;
    source.connect(offlineCtx.destination);
    source.start(0);
    const rendered = await offlineCtx.startRendering();
    const channelData = rendered.getChannelData(0);

    const wavBuffer = new ArrayBuffer(44 + channelData.length * 2);
    const view = new DataView(wavBuffer);

    const writeStr = (offset: number, str: string) => {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    };

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + channelData.length * 2, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true); // PCM
    view.setUint16(20, 1, true); // linear PCM
    view.setUint16(22, 1, true); // mono
    view.setUint32(24, targetSampleRate, true);
    view.setUint32(28, targetSampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, channelData.length * 2, true);

    let offset = 44;
    for (let i = 0; i < channelData.length; i++) {
      const sample = Math.max(-1, Math.min(1, channelData[i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }

    const wavBytes = new Uint8Array(wavBuffer);
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < wavBytes.length; i += chunkSize) {
      binary += String.fromCharCode(...wavBytes.subarray(i, i + chunkSize));
    }
    const base64Wav = btoa(binary);
    return {
      wavBlob: new Blob([wavBuffer], {type: 'audio/wav'}),
      base64Wav,
    };
  } finally {
    await ctx.close().catch(() => undefined);
  }
}

export async function transcribeRecordedAudio(
  audioBlob: Blob,
  config: ApiConfig,
  profile: LearningProfile,
  engine: 'azure' | 'google' | 'gemini-audio'
): Promise<string> {
  const lang = LANGUAGES[profile.language];
  const {wavBlob, base64Wav} = await blobToWav16kMono(audioBlob);

  if (engine === 'azure') {
    const region = config.azureRegion.trim().toLowerCase();
    const response = await fetch(
      `https://${encodeURIComponent(region)}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=${encodeURIComponent(lang.azureSttCode)}`,
      {
        method: 'POST',
        headers: {
          'Ocp-Apim-Subscription-Key': config.azureSpeechKey.trim(),
          'Content-Type': 'audio/wav; codecs=audio/pcm; samplerate=16000',
        },
        body: wavBlob,
      }
    );

    if (!response.ok) {
      throw new Error(`Azure Spracherkennung fehlgeschlagen (HTTP ${response.status}).`);
    }

    const data = await response.json();
    return (data?.DisplayText ?? '').trim();
  }

  if (engine === 'google') {
    const response = await fetch(
      `https://speech.googleapis.com/v1/speech:recognize?key=${encodeURIComponent(config.googleSpeechKey.trim())}`,
      {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          config: {
            encoding: 'LINEAR16',
            sampleRateHertz: 16000,
            languageCode: lang.googleSttCode,
            enableAutomaticPunctuation: true,
          },
          audio: {
            content: base64Wav,
          },
        }),
      }
    );

    if (!response.ok) {
      const errBody = await response.json().catch(() => null);
      throw new Error(errBody?.error?.message || `Google STT Fehler (${response.status}).`);
    }

    const data = await response.json();
    const transcript =
      data?.results?.map((r: {alternatives?: Array<{transcript?: string}>}) => r.alternatives?.[0]?.transcript ?? '').join(' ') ?? '';
    return transcript.trim();
  }

  return transcribeAudioWithGemini(config.geminiKey, base64Wav, 'audio/wav', profile);
}
