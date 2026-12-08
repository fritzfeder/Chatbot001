import {Check, Download, Eye, EyeOff, Loader2, RefreshCw, ShieldCheck, Trash2, X} from 'lucide-react';
import {useState} from 'react';
import {LANGUAGES} from '../constants/languages';
import {
  EffectiveLights,
  testAzureSpeechKey,
  testGeminiKey,
  testGoogleSpeechKey,
} from '../services/keyTester';
import {ApiConfig, LanguageId, SttEngine, TtsEngine} from '../types';
import {TrafficLightBadge} from './TrafficLightBadge';

interface ApiKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: ApiConfig;
  onUpdateConfig: (next: ApiConfig) => void;
  onClearKeys: () => void;
  effectiveLights: EffectiveLights;
  activeLanguage: LanguageId;
}

const AZURE_REGIONS = [
  'westeurope',
  'germanywestcentral',
  'northeurope',
  'switzerlandnorth',
  'eastus',
  'uksouth',
];

export function ApiKeyModal({
  isOpen,
  onClose,
  config,
  onUpdateConfig,
  onClearKeys,
  effectiveLights,
  activeLanguage,
}: ApiKeyModalProps) {
  const [showGemini, setShowGemini] = useState(false);
  const [showGoogle, setShowGoogle] = useState(false);
  const [showAzure, setShowAzure] = useState(false);
  const [testingGemini, setTestingGemini] = useState(false);
  const [testingGoogle, setTestingGoogle] = useState(false);
  const [testingAzure, setTestingAzure] = useState(false);
  const [testingAll, setTestingAll] = useState(false);
  const [downloadNote, setDownloadNote] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleDownloadSingleHtml = async () => {
    setDownloadNote(null);
    try {
      let res = await fetch('/parlo-github-index.html');
      if (!res.ok) {
        res = await fetch('./index.html');
      }
      if (!res.ok) {
        setDownloadNote('Bitte zuerst einmal bauen (dist/index.html bzw. docs/index.html).');
        return;
      }
      const html = await res.text();
      const unbuiltMarker = '/src/' + 'main.tsx';
      if (html.includes(unbuiltMarker)) {
        setDownloadNote('Hinweis: Im GitHub-Repo liegt die fertige Einzeldatei im Ordner docs/index.html.');
        return;
      }
      const blob = new Blob([html], {type: 'text/html;charset=utf-8'});
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'index.html';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setDownloadNote('Fertige index.html heruntergeladen – einfach auf GitHub hochladen!');
    } catch {
      setDownloadNote('Download fehlgeschlagen. Alternativ direkt docs/index.html aus dem Repo nutzen.');
    }
  };

  const lang = LANGUAGES[activeLanguage];

  const handleTestGemini = async () => {
    setTestingGemini(true);
    const result = await testGeminiKey(config.geminiKey);
    onUpdateConfig({...config, geminiStatus: result});
    setTestingGemini(false);
  };

  const handleTestGoogle = async () => {
    setTestingGoogle(true);
    const result = await testGoogleSpeechKey(config.googleSpeechKey);
    onUpdateConfig({...config, googleStatus: result});
    setTestingGoogle(false);
  };

  const handleTestAzure = async () => {
    setTestingAzure(true);
    const {result, detectedRegion} = await testAzureSpeechKey(
      config.azureSpeechKey,
      config.azureRegion
    );
    onUpdateConfig({
      ...config,
      azureRegion: detectedRegion ?? config.azureRegion,
      azureStatus: result,
    });
    setTestingAzure(false);
  };

  const handleTestAll = async () => {
    setTestingAll(true);
    const [gemRes, gglRes, azOutcome] = await Promise.all([
      testGeminiKey(config.geminiKey),
      testGoogleSpeechKey(config.googleSpeechKey),
      testAzureSpeechKey(config.azureSpeechKey, config.azureRegion),
    ]);
    onUpdateConfig({
      ...config,
      geminiStatus: gemRes,
      googleStatus: gglRes,
      azureRegion: azOutcome.detectedRegion ?? config.azureRegion,
      azureStatus: azOutcome.result,
    });
    setTestingAll(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-950/50 backdrop-blur-sm p-0 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ampel-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-t-3xl md:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl">
        {/* Sticky Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 id="ampel-modal-title" className="text-xl font-semibold text-slate-900 dark:text-slate-100">
              API-Keys &amp; Ampel-Prüfung
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Speicherung ausschließlich lokal auf diesem Gerät · Aktive Sprache: {lang.nameDe}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Schließen"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Active Language Live Traffic Light Overview */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Aktuelle Ampel für {lang.nameDe}
              </span>
              <button
                type="button"
                onClick={handleTestAll}
                disabled={testingAll}
                className="min-h-[40px] px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 disabled:opacity-60 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                {testingAll ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                <span>Alle prüfen</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Text-KI</span>
                  <TrafficLightBadge color={effectiveLights.text.color} label={effectiveLights.text.label} compact />
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {effectiveLights.text.detail}
                </p>
              </div>

              <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Hören (TTS)</span>
                  <TrafficLightBadge color={effectiveLights.tts.color} label={effectiveLights.tts.label} compact />
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {effectiveLights.tts.detail}
                </p>
              </div>

              <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Sprechen (STT)</span>
                  <TrafficLightBadge color={effectiveLights.stt.color} label={effectiveLights.stt.label} compact />
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {effectiveLights.stt.detail}
                </p>
              </div>
            </div>
          </div>

          {/* 1. Gemini Key */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  1. Google Gemini API-Key (Erforderlich für Gespräche)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Erzeugt die Antworten, sanfte Tipps und erkennt auf Wunsch Swahili-Audio.
                </p>
              </div>
              <TrafficLightBadge color={config.geminiStatus.status} label={config.geminiStatus.label} />
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <input
                  type={showGemini ? 'text' : 'password'}
                  value={config.geminiKey}
                  onChange={(e) =>
                    onUpdateConfig({
                      ...config,
                      geminiKey: e.target.value,
                      geminiStatus: e.target.value.trim()
                        ? {status: 'yellow', label: 'Nicht getestet', detail: 'Klicke auf „Testen“, um den Key zu prüfen.'}
                        : {status: 'red', label: 'Key fehlt', detail: 'Bitte Google Gemini API-Key eingeben.'},
                    })
                  }
                  placeholder="AIza..."
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full min-h-[44px] pl-3 pr-11 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="button"
                  onClick={() => setShowGemini((v) => !v)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] inline-flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  aria-label={showGemini ? 'Key verbergen' : 'Key anzeigen'}
                >
                  {showGemini ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <button
                type="button"
                onClick={handleTestGemini}
                disabled={testingGemini}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                {testingGemini ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                <span>Testen</span>
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">{config.geminiStatus.detail}</p>
          </div>

          {/* 2. Azure Speech */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  2. Azure Speech (Optional · Empfohlen für Tansania-Swahili)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Liefert echte tansanische Stimmen (Rehema / Daudi, sw-TZ) sowie natürliche polnische &amp; englische Stimmen.
                </p>
              </div>
              <TrafficLightBadge color={config.azureStatus.status} label={config.azureStatus.label} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="relative sm:col-span-2">
                <input
                  type={showAzure ? 'text' : 'password'}
                  value={config.azureSpeechKey}
                  onChange={(e) =>
                    onUpdateConfig({
                      ...config,
                      azureSpeechKey: e.target.value,
                      azureStatus: e.target.value.trim()
                        ? {status: 'yellow', label: 'Nicht getestet', detail: 'Klicke auf „Testen“, um Azure zu prüfen.'}
                        : {status: 'yellow', label: 'Optional', detail: 'Ohne Azure wird für EN/PL der iPad-Standard genutzt.'},
                    })
                  }
                  placeholder="Azure Speech Key"
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full min-h-[44px] pl-3 pr-11 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="button"
                  onClick={() => setShowAzure((v) => !v)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] inline-flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  aria-label={showAzure ? 'Key verbergen' : 'Key anzeigen'}
                >
                  {showAzure ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              <input
                type="text"
                list="azure-region-options"
                value={config.azureRegion}
                onChange={(e) => onUpdateConfig({...config, azureRegion: e.target.value})}
                placeholder="Region (z. B. germanywestcentral) oder Endpunkt-URL"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <datalist id="azure-region-options">
                {AZURE_REGIONS.map((r) => (
                  <option key={r} value={r} />
                ))}
              </datalist>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-slate-500 dark:text-slate-400 flex-1">{config.azureStatus.detail}</p>
              <button
                type="button"
                onClick={handleTestAzure}
                disabled={testingAzure}
                className="min-h-[40px] px-4 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                {testingAzure ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                <span>Testen</span>
              </button>
            </div>
          </div>

          {/* 3. Google Cloud Speech */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  3. Google Cloud Speech (Optional · Alternative zu Azure)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Unterstützt Polnisch, Englisch und sw-TZ STT (Google TTS nutzt für Swahili sw-KE).
                </p>
              </div>
              <TrafficLightBadge color={config.googleStatus.status} label={config.googleStatus.label} />
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <input
                  type={showGoogle ? 'text' : 'password'}
                  value={config.googleSpeechKey}
                  onChange={(e) =>
                    onUpdateConfig({
                      ...config,
                      googleSpeechKey: e.target.value,
                      googleStatus: e.target.value.trim()
                        ? {status: 'yellow', label: 'Nicht getestet', detail: 'Klicke auf „Testen“, um Google Speech zu prüfen.'}
                        : {status: 'yellow', label: 'Optional', detail: 'Kein Google-Speech-Key hinterlegt.'},
                    })
                  }
                  placeholder="Google Cloud Speech API-Key"
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full min-h-[44px] pl-3 pr-11 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="button"
                  onClick={() => setShowGoogle((v) => !v)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] inline-flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  aria-label={showGoogle ? 'Key verbergen' : 'Key anzeigen'}
                >
                  {showGoogle ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <button
                type="button"
                onClick={handleTestGoogle}
                disabled={testingGoogle}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                {testingGoogle ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                <span>Testen</span>
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">{config.googleStatus.detail}</p>
          </div>

          {/* Engine Preferences */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Bevorzugte Sprachausgabe (Hören)
              </label>
              <select
                value={config.ttsEngine}
                onChange={(e) => onUpdateConfig({...config, ttsEngine: e.target.value as TtsEngine})}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="auto">Automatisch (Azure → Google → iPad)</option>
                <option value="browser">Immer iPad-Standard (kostenlos)</option>
                <option value="azure">Immer Azure Neural Speech</option>
                <option value="google">Immer Google Cloud TTS</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Bevorzugte Spracherkennung (Mikrofon)
              </label>
              <select
                value={config.sttEngine}
                onChange={(e) => onUpdateConfig({...config, sttEngine: e.target.value as SttEngine})}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="auto">Automatisch (Azure → Google → iPad/Gemini)</option>
                <option value="browser">iPad-Diktat (Polnisch &amp; Englisch)</option>
                <option value="gemini-audio">Gemini Audio-Erkennung (gut für Swahili)</option>
                <option value="azure">Azure Spracherkennung</option>
                <option value="google">Google Cloud STT</option>
              </select>
            </div>
          </div>

          {/* Privacy & GitHub Note + Download & Clear Actions */}
          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs text-slate-500 dark:text-slate-400">
                <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  Alle Keys liegen nur in deinem Browser (<code className="font-mono">localStorage</code>). Für GitHub Pages im Repo den Ordner{' '}
                  <code className="font-mono text-slate-700 dark:text-slate-300">/docs</code> wählen oder die Einzeldatei herunterladen.
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleDownloadSingleHtml()}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>GitHub index.html laden</span>
                </button>

                <button
                  type="button"
                  onClick={onClearKeys}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-rose-200 dark:border-rose-900 text-xs font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/50 inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Keys lokal löschen</span>
                </button>
              </div>
            </div>
            {downloadNote && (
              <p className="text-xs text-blue-700 dark:text-blue-300">{downloadNote}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
