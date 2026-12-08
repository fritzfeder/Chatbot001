import {Moon, RotateCcw, Sun, Volume2} from 'lucide-react';
import {useState} from 'react';
import {
  ALL_LANGUAGE_IDS,
  CEFR_LEVELS,
  LANGUAGES,
  PRIMARY_LANGUAGE_IDS,
  SCENARIOS,
} from '../constants/languages';
import {formatEurEstimate, formatTokenCount} from '../services/usageTracker';
import {CefrLevel, LanguageId, LearningProfile, ScenarioId, UsagePeriodSummary} from '../types';

interface SidebarControlsProps {
  profile: LearningProfile;
  onChangeProfile: (next: LearningProfile) => void;
  onResetChat: () => void;
  onSelectLanguage: (langId: LanguageId) => void;
  usageSummary: {
    today: UsagePeriodSummary;
    week: UsagePeriodSummary;
    year: UsagePeriodSummary;
  };
  onResetTodayUsage: () => void;
  onResetAllUsage: () => void;
}

export function SidebarControls({
  profile,
  onChangeProfile,
  onResetChat,
  onSelectLanguage,
  usageSummary,
  onResetTodayUsage,
  onResetAllUsage,
}: SidebarControlsProps) {
  const [confirmingReset, setConfirmingReset] = useState(false);
  const activeLang = LANGUAGES[profile.language];
  const secondaryLanguages = ALL_LANGUAGE_IDS.filter((id) => !PRIMARY_LANGUAGE_IDS.includes(id));

  return (
    <div className="space-y-6">
      {/* Primary Languages */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Hauptsprachen
          </span>
          <span className="text-xs text-slate-400 dark:text-slate-500">
            {activeLang.nativeName} · {activeLang.regionHint}
          </span>
        </div>
        <div className="grid grid-cols-1 gap-1.5">
          {PRIMARY_LANGUAGE_IDS.map((id) => {
            const item = LANGUAGES[id];
            const selected = profile.language === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectLanguage(id)}
                className={`min-h-[44px] w-full px-3.5 py-2.5 rounded-xl text-left border transition-colors flex items-center justify-between gap-2 ${
                  selected
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                }`}
              >
                <span className="text-sm font-medium whitespace-nowrap">{item.nameDe}</span>
                <span
                  className={`text-xs whitespace-nowrap ${
                    selected ? 'text-blue-100' : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {item.nativeName}
                </span>
              </button>
            );
          })}
        </div>

        {/* Additional Languages Dropdown */}
        <div className="pt-1">
          <label className="sr-only" htmlFor="extra-language-select">
            Weitere Sprachen
          </label>
          <select
            id="extra-language-select"
            value={secondaryLanguages.includes(profile.language) ? profile.language : ''}
            onChange={(e) => {
              if (e.target.value) onSelectLanguage(e.target.value as LanguageId);
            }}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium text-slate-600 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="">Weitere Sprachen wählen…</option>
            {secondaryLanguages.map((id) => (
              <option key={id} value={id}>
                {LANGUAGES[id].nameDe} ({LANGUAGES[id].nativeName})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Level */}
      <div className="space-y-2">
        <label htmlFor="level-select" className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
          Sprachniveau
        </label>
        <select
          id="level-select"
          value={profile.level}
          onChange={(e) => onChangeProfile({...profile, level: e.target.value as CefrLevel})}
          className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
        >
          {CEFR_LEVELS.map((lvl) => (
            <option key={lvl.id} value={lvl.id}>
              {lvl.label}
            </option>
          ))}
        </select>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {CEFR_LEVELS.find((l) => l.id === profile.level)?.description}
        </p>
      </div>

      {/* Scenario */}
      <div className="space-y-2">
        <label htmlFor="scenario-select" className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
          Gesprächsthema
        </label>
        <select
          id="scenario-select"
          value={profile.scenario}
          onChange={(e) => onChangeProfile({...profile, scenario: e.target.value as ScenarioId})}
          className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
        >
          {SCENARIOS.map((sc) => (
            <option key={sc.id} value={sc.id}>
              {sc.label}
            </option>
          ))}
        </select>
      </div>

      {/* Speech Rate */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label htmlFor="speech-rate" className="text-xs font-semibold text-slate-600 dark:text-slate-300 inline-flex items-center gap-1.5">
            <Volume2 className="h-3.5 w-3.5" />
            <span>Sprechtempo</span>
          </label>
          <span className="text-xs font-mono tabular-nums text-slate-700 dark:text-slate-200">
            {profile.speechRate.toFixed(2)}×
          </span>
        </div>
        <input
          id="speech-rate"
          type="range"
          min="0.75"
          max="1.15"
          step="0.05"
          value={profile.speechRate}
          onChange={(e) => onChangeProfile({...profile, speechRate: parseFloat(e.target.value)})}
          className="w-full accent-blue-600 cursor-pointer h-2"
        />
        <div className="flex justify-between text-[11px] text-slate-400 dark:text-slate-500">
          <span>Langsam</span>
          <span>Normal</span>
          <span>Flott</span>
        </div>
      </div>

      {/* Voice Gender */}
      <div className="space-y-2">
        <span className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
          Stimme (Azure / Google)
        </span>
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => onChangeProfile({...profile, voiceGender: 'female'})}
            className={`min-h-[40px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              profile.voiceGender === 'female'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Weiblich
          </button>
          <button
            type="button"
            onClick={() => onChangeProfile({...profile, voiceGender: 'male'})}
            className={`min-h-[40px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              profile.voiceGender === 'male'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Männlich
          </button>
        </div>
      </div>

      {/* Toggles */}
      <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
        <label className="flex items-center justify-between gap-3 min-h-[44px] cursor-pointer">
          <span className="text-sm text-slate-700 dark:text-slate-200">Automatisch vorlesen</span>
          <input
            type="checkbox"
            checked={profile.autoSpeak}
            onChange={(e) => onChangeProfile({...profile, autoSpeak: e.target.checked})}
            className="h-5 w-5 rounded accent-blue-600"
          />
        </label>

        <label className="flex items-center justify-between gap-3 min-h-[44px] cursor-pointer">
          <span className="text-sm text-slate-700 dark:text-slate-200">Sanfte Lerntipps zeigen</span>
          <input
            type="checkbox"
            checked={profile.showTips}
            onChange={(e) => onChangeProfile({...profile, showTips: e.target.checked})}
            className="h-5 w-5 rounded accent-blue-600"
          />
        </label>
      </div>

      {/* Token & Cost Estimation */}
      <div className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Token &amp; Kostenschätzung
          </span>
          {!confirmingReset && (
            <button
              type="button"
              onClick={() => setConfirmingReset(true)}
              disabled={usageSummary.year.totalTokens === 0}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 disabled:opacity-40 transition-colors"
            >
              Zurücksetzen
            </button>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 bg-slate-50/70 dark:bg-slate-950/50">
          {[
            {label: 'Heute', data: usageSummary.today},
            {label: 'Woche', data: usageSummary.week},
            {label: 'Jahr', data: usageSummary.year},
          ].map((row) => (
            <div key={row.label} className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">{row.label}</span>
              <div className="text-right tabular-nums">
                <span className="text-slate-500 dark:text-slate-400">
                  {formatTokenCount(row.data.totalTokens)} Token
                </span>
                <span className="mx-1.5 text-slate-300 dark:text-slate-600">·</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {formatEurEstimate(row.data.estimatedCostEur)}
                </span>
              </div>
            </div>
          ))}
        </div>

        {confirmingReset ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                onResetTodayUsage();
                setConfirmingReset(false);
              }}
              className="flex-1 min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              Nur heute
            </button>
            <button
              type="button"
              onClick={() => {
                onResetAllUsage();
                setConfirmingReset(false);
              }}
              className="flex-1 min-h-[38px] px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-medium hover:bg-rose-700 whitespace-nowrap"
            >
              Alles löschen
            </button>
            <button
              type="button"
              onClick={() => setConfirmingReset(false)}
              className="min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 whitespace-nowrap"
            >
              Abbrechen
            </button>
          </div>
        ) : (
          <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-relaxed">
            Schätzung nach Gemini-Flash-Tarif (im kostenlosen Free Tier 0,00 €).
          </p>
        )}
      </div>

      {/* Theme & Reset */}
      <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => onChangeProfile({...profile, darkMode: !profile.darkMode})}
          className="flex-1 min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
        >
          {profile.darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          <span>{profile.darkMode ? 'Tagmodus' : 'Abendmodus'}</span>
        </button>

        <button
          type="button"
          onClick={onResetChat}
          className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          title="Neues Gespräch beginnen"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Neu</span>
        </button>
      </div>
    </div>
  );
}
