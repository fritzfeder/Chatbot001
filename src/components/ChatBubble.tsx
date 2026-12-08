import {ChevronDown, ChevronUp, Languages, Lightbulb, Turtle, Volume2, VolumeX} from 'lucide-react';
import {useState} from 'react';
import {ChatMessage} from '../types';

interface ChatBubbleProps {
  message: ChatMessage;
  showTipsGlobally: boolean;
  isSpeaking: boolean;
  onSpeak: (text: string, slow?: boolean) => void;
  onStopSpeaking: () => void;
}

export function ChatBubble({
  message,
  showTipsGlobally,
  isSpeaking,
  onSpeak,
  onStopSpeaking,
}: ChatBubbleProps) {
  const [showTranslation, setShowTranslation] = useState(false);
  const [tipExpanded, setTipExpanded] = useState(true);

  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[88%] sm:max-w-[78%] space-y-1">
          <div className="rounded-2xl rounded-br-md bg-blue-600 text-white px-4 py-3.5 text-[18px] sm:text-[19px] leading-relaxed shadow-xs">
            {message.text}
          </div>
          <div className="flex items-center justify-end gap-1.5 text-xs text-slate-400 dark:text-slate-500 px-1">
            <span>{message.inputSource === 'voice' ? 'Gesprochen' : 'Getippt'}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{message.timestamp}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start">
      <div className="max-w-[94%] sm:max-w-[86%] space-y-3">
        <div
          className={`rounded-2xl rounded-bl-md border px-5 py-4 shadow-xs ${
            message.isError
              ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-900 dark:text-rose-100'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100'
          }`}
        >
          <p className="text-[18px] sm:text-[20px] leading-relaxed whitespace-pre-wrap">{message.text}</p>

          {/* Optional German translation */}
          {showTranslation && message.translationDe && (
            <div className="mt-3.5 pt-3 border-t border-slate-100 dark:border-slate-800 text-[15px] sm:text-[16px] text-slate-600 dark:text-slate-300 leading-relaxed">
              {message.translationDe}
            </div>
          )}

          {/* Audio & Translation Controls */}
          {!message.isError && (
            <div className="mt-3.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
              {isSpeaking ? (
                <button
                  type="button"
                  onClick={onStopSpeaking}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <VolumeX className="h-4 w-4" />
                  <span>Stopp</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onSpeak(message.text, false)}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Volume2 className="h-4 w-4" />
                  <span>Anhören</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onSpeak(message.text, true)}
                className="min-h-[42px] px-3.5 py-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <Turtle className="h-4 w-4" />
                <span>Langsamer</span>
              </button>

              {message.translationDe && (
                <button
                  type="button"
                  onClick={() => setShowTranslation((v) => !v)}
                  className={`min-h-[42px] px-3.5 py-2 rounded-xl text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
                    showTranslation
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Languages className="h-4 w-4" />
                  <span>{showTranslation ? 'Übersetzung ausblenden' : 'Auf Deutsch'}</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Gentle, collapsible tip below the reply (no harsh borders or red marks) */}
        {showTipsGlobally && message.gentleTip && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 px-4 py-3">
            <button
              type="button"
              onClick={() => setTipExpanded((v) => !v)}
              className="w-full min-h-[40px] flex items-center justify-between gap-2 text-left text-[15px] font-semibold text-slate-800 dark:text-slate-200"
            >
              <span className="inline-flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>Sanfter Tipp für dich</span>
              </span>
              {tipExpanded ? <ChevronUp className="h-4 w-4 shrink-0" /> : <ChevronDown className="h-4 w-4 shrink-0" />}
            </button>

            {tipExpanded && (
              <div className="mt-2.5 pt-2.5 border-t border-slate-200/70 dark:border-slate-800 space-y-2 text-[15px] sm:text-[16px] text-slate-700 dark:text-slate-200 leading-relaxed">
                {message.gentleTip.originalFragment && (
                  <p className="text-slate-500 dark:text-slate-400">
                    Deine Version: <span className="italic">„{message.gentleTip.originalFragment}“</span>
                  </p>
                )}
                <p className="text-slate-900 dark:text-slate-100 font-semibold">
                  Natürlicher klingt: „{message.gentleTip.naturalAlternative}“
                </p>
                <p>{message.gentleTip.friendlyNote}</p>
              </div>
            )}
          </div>
        )}

        <div className="px-1 text-xs text-slate-400 dark:text-slate-500 tabular-nums">
          {message.timestamp}
        </div>
      </div>
    </div>
  );
}
