import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Mic,
  Send,
  SlidersHorizontal,
  Square,
  X,
  XCircle,
} from 'lucide-react';
import {FormEvent, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {ApiKeyModal} from './components/ApiKeyModal';
import {ChatBubble} from './components/ChatBubble';
import {SidebarControls} from './components/SidebarControls';
import {LANGUAGES, PRIMARY_LANGUAGE_IDS} from './constants/languages';
import {sendTutorMessage} from './services/geminiService';
import {resolveEffectiveLights} from './services/keyTester';
import {
  hasBrowserSpeechRecognition,
  hasBrowserTtsVoice,
  speakText,
  stopAllSpeech,
  transcribeRecordedAudio,
} from './services/speechService';
import {
  clearStoredKeys,
  loadApiConfig,
  loadChats,
  loadProfile,
  saveApiConfig,
  saveChats,
  saveProfile,
} from './services/storage';
import {
  formatEurEstimate,
  formatTokenCount,
  loadTokenUsage,
  recordTokenUsage,
  resetAllTokenUsage,
  resetTodayTokenUsage,
  summarizeTokenUsage,
} from './services/usageTracker';
import {
  ApiConfig,
  ChatMessage,
  LanguageId,
  LearningProfile,
  TokenUsageStore,
  TrafficLightColor,
} from './types';

function nowTime(): string {
  return new Date().toLocaleTimeString('de-DE', {hour: '2-digit', minute: '2-digit'});
}

function createStarterMessage(langId: LanguageId): ChatMessage {
  const starter = LANGUAGES[langId].starterGreeting;
  return {
    id: `starter-${langId}-${Date.now()}`,
    role: 'assistant',
    text: starter.text,
    translationDe: starter.translationDe,
    gentleTip: null,
    suggestions: starter.suggestions,
    timestamp: nowTime(),
    language: langId,
  };
}

function LightDotIcon({color}: {color: TrafficLightColor}) {
  if (color === 'green') {
    return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />;
  }
  if (color === 'yellow') {
    return <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />;
  }
  return <XCircle className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400 shrink-0" aria-hidden="true" />;
}

export default function App() {
  const [apiConfig, setApiConfig] = useState<ApiConfig>(() => loadApiConfig());
  const [profile, setProfile] = useState<LearningProfile>(() => loadProfile());
  const [chatsByLang, setChatsByLang] = useState<Partial<Record<LanguageId, ChatMessage[]>>>(() => {
    const saved = loadChats();
    const initialLang = loadProfile().language;
    if (!saved[initialLang] || saved[initialLang]!.length === 0) {
      return {...saved, [initialLang]: [createStarterMessage(initialLang)]};
    }
    return saved;
  });

  const [inputText, setInputText] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [inlineNotice, setInlineNotice] = useState<string | null>(null);
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);
  const [voicesVersion, setVoicesVersion] = useState(0);
  const [tokenUsage, setTokenUsage] = useState<TokenUsageStore>(() => loadTokenUsage());

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<{stop: () => void} | null>(null);

  const activeMessages = useMemo(() => {
    const list = chatsByLang[profile.language];
    if (!list || list.length === 0) {
      return [createStarterMessage(profile.language)];
    }
    return list;
  }, [chatsByLang, profile.language]);

  const latestSuggestions = useMemo(() => {
    for (let i = activeMessages.length - 1; i >= 0; i--) {
      const msg = activeMessages[i];
      if (msg.role === 'assistant' && msg.suggestions && msg.suggestions.length > 0) {
        return msg.suggestions;
      }
    }
    return [];
  }, [activeMessages]);

  // Sync dark mode on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', profile.darkMode);
  }, [profile.darkMode]);

  // Listen for browser SpeechSynthesis voice list updates on iPad Safari
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;
    if (typeof synth.addEventListener !== 'function') return;
    const handleVoices = () => setVoicesVersion((v) => v + 1);
    synth.addEventListener('voiceschanged', handleVoices);
    return () => {
      if (typeof synth.removeEventListener === 'function') {
        synth.removeEventListener('voiceschanged', handleVoices);
      }
    };
  }, []);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({behavior: 'smooth'});
  }, [activeMessages.length, isGenerating]);

  const effectiveLights = useMemo(() => {
    void voicesVersion;
    return resolveEffectiveLights(
      apiConfig,
      profile.language,
      hasBrowserTtsVoice(profile.language),
      hasBrowserSpeechRecognition()
    );
  }, [apiConfig, profile.language, voicesVersion]);

  const usageSummary = useMemo(() => summarizeTokenUsage(tokenUsage), [tokenUsage]);

  const handleRecordUsage = useCallback((inputTokens: number, outputTokens: number) => {
    setTokenUsage((prev) => recordTokenUsage(prev, inputTokens, outputTokens));
  }, []);

  const handleResetTodayUsage = useCallback(() => {
    setTokenUsage((prev) => resetTodayTokenUsage(prev));
  }, []);

  const handleResetAllUsage = useCallback(() => {
    setTokenUsage(resetAllTokenUsage());
  }, []);

  const updateConfig = useCallback((next: ApiConfig) => {
    setApiConfig(next);
    saveApiConfig(next);
  }, []);

  const updateProfile = useCallback((next: LearningProfile) => {
    setProfile(next);
    saveProfile(next);
  }, []);

  const updateActiveMessages = useCallback(
    (langId: LanguageId, nextMessages: ChatMessage[]) => {
      setChatsByLang((prev) => {
        const updated = {...prev, [langId]: nextMessages};
        saveChats(updated);
        return updated;
      });
    },
    []
  );

  const handleSelectLanguage = useCallback(
    (langId: LanguageId) => {
      stopAllSpeech();
      setSpeakingMessageId(null);
      setInlineNotice(null);
      const nextProfile = {...profile, language: langId};
      updateProfile(nextProfile);
      setChatsByLang((prev) => {
        if (prev[langId] && prev[langId]!.length > 0) return prev;
        const updated = {...prev, [langId]: [createStarterMessage(langId)]};
        saveChats(updated);
        return updated;
      });
      setShowMobileSidebar(false);
    },
    [profile, updateProfile]
  );

  const handleResetChat = useCallback(() => {
    stopAllSpeech();
    setSpeakingMessageId(null);
    setInlineNotice(null);
    updateActiveMessages(profile.language, [createStarterMessage(profile.language)]);
    setShowMobileSidebar(false);
  }, [profile.language, updateActiveMessages]);

  const handleSpeakMessage = useCallback(
    async (msgId: string, text: string, slow = false) => {
      try {
        setInlineNotice(null);
        setSpeakingMessageId(msgId);
        const rate = slow ? Math.max(0.7, profile.speechRate - 0.15) : profile.speechRate;
        await speakText(text, apiConfig, profile, rate);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Sprachausgabe fehlgeschlagen.';
        setInlineNotice(message);
      } finally {
        setSpeakingMessageId(null);
      }
    },
    [apiConfig, profile]
  );

  const handleStopSpeaking = useCallback(() => {
    stopAllSpeech();
    setSpeakingMessageId(null);
  }, []);

  const handleSendText = useCallback(
    async (rawText: string, source: 'text' | 'voice' = 'text') => {
      const text = rawText.trim();
      if (!text || isGenerating) return;

      setInlineNotice(null);
      if (source === 'text') setInputText('');

      const userMessage: ChatMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        text,
        timestamp: nowTime(),
        language: profile.language,
        inputSource: source,
      };

      const nextHistory = [...activeMessages, userMessage];
      updateActiveMessages(profile.language, nextHistory);
      setIsGenerating(true);

      try {
        const replyData = await sendTutorMessage(apiConfig.geminiKey, profile, nextHistory, text);
        handleRecordUsage(replyData.tokenUsage.inputTokens, replyData.tokenUsage.outputTokens);
        const assistantMessage: ChatMessage = {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          text: replyData.reply,
          translationDe: replyData.translationDe,
          gentleTip: replyData.gentleTip,
          suggestions: replyData.suggestions,
          timestamp: nowTime(),
          language: profile.language,
        };

        updateActiveMessages(profile.language, [...nextHistory, assistantMessage]);

        if (profile.autoSpeak && effectiveLights.tts.activeEngine !== 'none') {
          void handleSpeakMessage(assistantMessage.id, assistantMessage.text, false);
        }
      } catch (err) {
        const errorText = err instanceof Error ? err.message : 'Unbekannter Fehler bei Gemini.';
        const errorMsg: ChatMessage = {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: errorText,
          timestamp: nowTime(),
          language: profile.language,
          isError: true,
        };
        updateActiveMessages(profile.language, [...nextHistory, errorMsg]);
      } finally {
        setIsGenerating(false);
      }
    },
    [
      activeMessages,
      apiConfig.geminiKey,
      effectiveLights.tts.activeEngine,
      handleRecordUsage,
      handleSpeakMessage,
      isGenerating,
      profile,
      updateActiveMessages,
    ]
  );

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    void handleSendText(inputText, 'text');
  };

  const cleanupMediaStream = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
  };

  const handleToggleRecording = async () => {
    if (isGenerating || isTranscribing) return;

    // Stop active recording
    if (isRecording) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
        recognitionRef.current = null;
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      setIsRecording(false);
      return;
    }

    stopAllSpeech();
    setSpeakingMessageId(null);
    setInlineNotice(null);

    const sttEngine = effectiveLights.stt.activeEngine;
    if (sttEngine === 'none') {
      setInlineNotice(effectiveLights.stt.detail);
      setShowKeyModal(true);
      return;
    }

    // 1. Browser Web Speech Recognition (Polnisch / Englisch)
    if (sttEngine === 'browser') {
      try {
        const w = window as unknown as {
          SpeechRecognition?: new () => {
            lang: string;
            interimResults: boolean;
            maxAlternatives: number;
            onresult: (e: {results: ArrayLike<ArrayLike<{transcript: string}>>}) => void;
            onerror: (e: {error: string}) => void;
            onend: () => void;
            start: () => void;
            stop: () => void;
          };
          webkitSpeechRecognition?: new () => {
            lang: string;
            interimResults: boolean;
            maxAlternatives: number;
            onresult: (e: {results: ArrayLike<ArrayLike<{transcript: string}>>}) => void;
            onerror: (e: {error: string}) => void;
            onend: () => void;
            start: () => void;
            stop: () => void;
          };
        };
        const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
        if (!SpeechRec) {
          setInlineNotice('Spracherkennung wird von diesem Browser nicht unterstützt.');
          return;
        }
        const recognition = new SpeechRec();
        recognition.lang = profile.language;
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        let captured = '';
        recognition.onresult = (event) => {
          const first = event.results?.[0]?.[0]?.transcript ?? '';
          captured = first.trim();
        };
        recognition.onerror = (event) => {
          setIsRecording(false);
          recognitionRef.current = null;
          if (event.error === 'not-allowed') {
            setInlineNotice('Mikrofonzugriff wurde im Safari/Browser nicht erlaubt.');
          } else if (event.error === 'language-not-supported') {
            setInlineNotice('Diese Sprache wird vom iPad-Diktat nicht unterstützt – bitte Azure, Google oder Gemini Audio wählen.');
          } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
            setInlineNotice(`Spracherkennung unterbrochen (${event.error}).`);
          }
        };
        recognition.onend = () => {
          setIsRecording(false);
          recognitionRef.current = null;
          if (captured) {
            void handleSendText(captured, 'voice');
          }
        };

        recognitionRef.current = recognition;
        setIsRecording(true);
        recognition.start();
        return;
      } catch {
        setIsRecording(false);
        setInlineNotice('iPad-Spracherkennung konnte nicht gestartet werden.');
        return;
      }
    }

    // 2. MediaRecorder + WAV conversion for Azure STT / Google STT / Gemini Audio
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setInlineNotice('Mikrofon-Aufnahme erfordert HTTPS (z. B. über GitHub Pages).');
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({audio: true});
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const mimeType = recorder.mimeType || 'audio/mp4';
        const blob = new Blob(audioChunksRef.current, {type: mimeType});
        cleanupMediaStream();

        if (blob.size < 400) {
          setInlineNotice('Aufnahme war zu kurz – tippe einfach erneut aufs Mikrofon.');
          return;
        }

        setIsTranscribing(true);
        try {
          const transcript = await transcribeRecordedAudio(
            blob,
            apiConfig,
            profile,
            sttEngine as 'azure' | 'google' | 'gemini-audio',
            (usage) => handleRecordUsage(usage.inputTokens, usage.outputTokens)
          );
          if (!transcript) {
            setInlineNotice('Ich konnte leider nichts verstehen. Versuch es einfach noch einmal.');
          } else {
            await handleSendText(transcript, 'voice');
          }
        } catch (err) {
          setInlineNotice(err instanceof Error ? err.message : 'Transkription fehlgeschlagen.');
        } finally {
          setIsTranscribing(false);
        }
      };

      setIsRecording(true);
      recorder.start();
    } catch {
      cleanupMediaStream();
      setIsRecording(false);
      setInlineNotice('Bitte erlaube den Mikrofonzugriff in Safari, um zu sprechen.');
    }
  };

  const activeLang = LANGUAGES[profile.language];
  const overallAmpelColor: TrafficLightColor =
    effectiveLights.text.color === 'red' ||
    effectiveLights.tts.color === 'red' ||
    effectiveLights.stt.color === 'red'
      ? 'red'
      : effectiveLights.text.color === 'green' &&
          effectiveLights.tts.color === 'green' &&
          effectiveLights.stt.color === 'green'
        ? 'green'
        : 'yellow';

  return (
    <div className="min-h-dvh flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Compact 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 h-14 pt-safe bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          {/* Zone 1: Single-line Brand Wordmark */}
          <span className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
            Parlo
          </span>

          {/* Zone 2: Primary Language Links (Desktop & iPad) */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {PRIMARY_LANGUAGE_IDS.map((id) => {
              const item = LANGUAGES[id];
              const active = profile.language === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelectLanguage(id)}
                  className={`min-h-[40px] px-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-blue-600 text-slate-900 dark:text-slate-100 font-semibold'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {item.shortLabel}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setShowMobileSidebar(true)}
              className="lg:hidden min-h-[40px] px-1 border-b-2 border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 whitespace-nowrap shrink-0"
            >
              Lernoptionen
            </button>
          </nav>

          {/* Zone 3: Single Primary Action (API-Ampel) + Mobile Drawer Trigger */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowMobileSidebar(true)}
              className="md:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              aria-label="Sprache und Lernoptionen öffnen"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setShowKeyModal(true)}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors inline-flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap shrink-0"
              aria-label="API-Keys und Ampelstatus öffnen"
            >
              <LightDotIcon color={overallAmpelColor} />
              <span>API-Ampel</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Workspace (2-Column on Desktop/iPad Landscape, Spacious Single Column on Portrait) */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-4 sm:py-6 flex gap-6 min-h-0">
        {/* Desktop / iPad Landscape Left Sidebar */}
        <aside className="hidden lg:block w-80 shrink-0">
          <div className="sticky top-20 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <SidebarControls
              profile={profile}
              onChangeProfile={updateProfile}
              onResetChat={handleResetChat}
              onSelectLanguage={handleSelectLanguage}
              usageSummary={usageSummary}
              onResetTodayUsage={handleResetTodayUsage}
              onResetAllUsage={handleResetAllUsage}
            />
          </div>
        </aside>

        {/* Conversation Stage */}
        <section className="flex-1 flex flex-col min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          {/* Sub-header metadata line (unboxed, zero pills) */}
          <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-100">
                {activeLang.nameDe}
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                <span>Niveau {profile.level}</span>
                <span aria-hidden="true">·</span>
                <span>Tempo {profile.speechRate.toFixed(2)}×</span>
                <span aria-hidden="true">·</span>
                <span>{profile.showTips ? 'Sanfte Tipps aktiv' : 'Tipps ausgeblendet'}</span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => setShowMobileSidebar(true)}
                  className="lg:pointer-events-none underline decoration-slate-300 dark:decoration-slate-700 lg:no-underline tabular-nums hover:text-slate-800 dark:hover:text-slate-200"
                  title="Token & Kostenschätzung anzeigen"
                >
                  Heute: {formatTokenCount(usageSummary.today.totalTokens)} Token ({formatEurEstimate(usageSummary.today.estimatedCostEur)})
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <LightDotIcon color={effectiveLights.text.color} />
                <span>Text</span>
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <LightDotIcon color={effectiveLights.tts.color} />
                <span>Hören</span>
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <LightDotIcon color={effectiveLights.stt.color} />
                <span>Sprechen</span>
              </span>
            </div>
          </div>

          {/* Calm Setup Notices (No arrival popup!) */}
          {(!apiConfig.geminiKey.trim() ||
            (profile.language === 'sw-TZ' && effectiveLights.tts.activeEngine === 'none')) && (
            <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-sm text-slate-700 dark:text-slate-300 space-y-1 leading-relaxed">
                {!apiConfig.geminiKey.trim() && (
                  <p>
                    <span className="font-semibold">Erster Schritt:</span> Hinterlege deinen Gemini API-Key lokal, um das Gespräch zu starten.
                  </p>
                )}
                {profile.language === 'sw-TZ' && effectiveLights.tts.activeEngine === 'none' && (
                  <p>
                    <span className="font-semibold">Hinweis zu Tansania-Swahili:</span> Das iPad hat keine eingebaute Swahili-Stimme. Für Sprachausgabe empfiehlt sich ein Azure-Speech-Key (Rehema / Daudi).
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowKeyModal(true)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
              >
                Keys &amp; Ampel öffnen
              </button>
            </div>
          )}

          {/* Chat Thread */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-5 bg-slate-50/50 dark:bg-slate-950/40">
            {activeMessages.map((msg) => (
              <ChatBubble
                key={msg.id}
                message={msg}
                showTipsGlobally={profile.showTips}
                isSpeaking={speakingMessageId === msg.id}
                onSpeak={(txt, slow) => void handleSpeakMessage(msg.id, txt, slow)}
                onStopSpeaking={handleStopSpeaking}
              />
            ))}

            {isGenerating && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 text-sm text-slate-500 dark:text-slate-400 inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                  <span>Parlo überlegt…</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Inline Gentle Error / Notice */}
          {inlineNotice && (
            <div className="px-4 sm:px-6 py-3 bg-amber-50 dark:bg-amber-950/50 border-t border-amber-200 dark:border-amber-900 flex items-center justify-between gap-3 text-sm text-amber-900 dark:text-amber-200">
              <span>{inlineNotice}</span>
              <button
                type="button"
                onClick={() => setInlineNotice(null)}
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg hover:bg-amber-100 dark:hover:bg-amber-900/50"
                aria-label="Hinweis schließen"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Stress-Free Reply Suggestions */}
          {latestSuggestions.length > 0 && !isGenerating && (
            <div className="px-4 sm:px-6 py-3 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 mb-2">
                Ideen zum Antworten (optional antippen)
              </div>
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {latestSuggestions.map((s, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => void handleSendText(s.text, 'text')}
                    className="min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors shrink-0 max-w-[320px]"
                    title={s.germanHint}
                  >
                    <div className="text-[15px] sm:text-[16px] font-medium text-slate-900 dark:text-slate-100 leading-snug">
                      {s.text}
                    </div>
                    <div className="text-[13px] sm:text-[14px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                      {s.germanHint}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Bottom Thumb-Zone Composer & Tap-to-Talk Microphone */}
          <form
            onSubmit={handleFormSubmit}
            className="p-3 sm:p-4 pb-safe border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
          >
            <div className="flex items-end gap-2.5">
              {/* Large iPad-friendly Tap-to-Talk Mic Button */}
              <button
                type="button"
                onClick={() => void handleToggleRecording()}
                disabled={isGenerating || isTranscribing}
                className={`min-h-[52px] min-w-[52px] px-4 rounded-2xl font-medium text-base inline-flex items-center justify-center gap-2 transition-colors shrink-0 ${
                  isRecording
                    ? 'bg-rose-600 text-white hover:bg-rose-700'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700'
                } disabled:opacity-50`}
                aria-label={isRecording ? 'Aufnahme beenden und senden' : 'Sprechen'}
              >
                {isTranscribing ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : isRecording ? (
                  <>
                    <Square className="h-4 w-4 fill-current" />
                    <span className="hidden sm:inline">Stopp</span>
                  </>
                ) : (
                  <Mic className="h-5 w-5" />
                )}
              </button>

              <div className="flex-1 relative">
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  disabled={isRecording || isTranscribing}
                  placeholder={
                    isRecording
                      ? 'Ich höre zu… Tippe auf Stopp zum Senden'
                      : isTranscribing
                        ? 'Sprache wird erkannt…'
                        : `Auf ${activeLang.shortLabel} (oder Deutsch) schreiben…`
                  }
                  className="w-full min-h-[52px] px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-[17px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:opacity-60"
                />
              </div>

              <button
                type="submit"
                disabled={!inputText.trim() || isGenerating || isRecording || isTranscribing}
                className="min-h-[52px] min-w-[52px] px-4 rounded-2xl bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 inline-flex items-center justify-center transition-colors shrink-0"
                aria-label="Nachricht senden"
              >
                <Send className="h-5 w-5" />
              </button>
            </div>
          </form>
        </section>
      </main>

      {/* Mobile / Portrait iPad Slide-over Sidebar Drawer */}
      {showMobileSidebar && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex justify-end bg-slate-950/50 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Lernoptionen"
        >
          <div className="w-full max-w-sm h-full overflow-y-auto bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 p-5 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Sprache &amp; Lernoptionen
              </h2>
              <button
                type="button"
                onClick={() => setShowMobileSidebar(false)}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Schließen"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <SidebarControls
              profile={profile}
              onChangeProfile={updateProfile}
              onResetChat={handleResetChat}
              onSelectLanguage={handleSelectLanguage}
              usageSummary={usageSummary}
              onResetTodayUsage={handleResetTodayUsage}
              onResetAllUsage={handleResetAllUsage}
            />
          </div>
        </div>
      )}

      {/* API-Key & Traffic Light Modal */}
      <ApiKeyModal
        isOpen={showKeyModal}
        onClose={() => setShowKeyModal(false)}
        config={apiConfig}
        onUpdateConfig={updateConfig}
        onClearKeys={() => updateConfig(clearStoredKeys())}
        effectiveLights={effectiveLights}
        activeLanguage={profile.language}
      />
    </div>
  );
}
