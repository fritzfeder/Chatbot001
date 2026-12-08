import {Moon, RotateCcw, Sun, Volume2} from 'lucide-react';
import {
  ALL_LANGUAGE_IDS,
  CEFR_LEVELS,
  LANGUAGES,
  PRIMARY_LANGUAGE_IDS,
  SCENARIOS,
} from '../constants/languages';
import {CefrLevel, LanguageId, LearningProfile, ScenarioId} from '../types';

interface SidebarControlsProps {
  profile: LearningProfile;
  onChangeProfile: (next: LearningProfile) => void;
  onResetChat: () => void;
  onSelectLanguage: (langId: LanguageId) => void;
}

export function SidebarControls({
  profile,
  onChangeProfile,
  onResetChat,
  onSelectLanguage,
}: SidebarControlsProps) {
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
