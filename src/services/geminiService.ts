import {CEFR_LEVELS, LANGUAGES, SCENARIOS} from '../constants/languages';
import {ChatMessage, GentleTip, LearningProfile, ReplySuggestion} from '../types';

export interface GeminiTokenUsage {
  inputTokens: number;
  outputTokens: number;
}

export interface GeminiTutorResponse {
  reply: string;
  translationDe: string;
  gentleTip: GentleTip | null;
  suggestions: ReplySuggestion[];
  tokenUsage: GeminiTokenUsage;
}

function extractUsageMetadata(
  data: {usageMetadata?: {promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number}},
  fallbackPromptChars: number,
  fallbackOutputChars: number
): GeminiTokenUsage {
  const meta = data?.usageMetadata;
  if (meta && (typeof meta.promptTokenCount === 'number' || typeof meta.candidatesTokenCount === 'number')) {
    const inputTokens = meta.promptTokenCount ?? 0;
    const outputTokens = (meta.candidatesTokenCount ?? 0) + (meta.thoughtsTokenCount ?? 0);
    return {inputTokens, outputTokens};
  }
  return {
    inputTokens: Math.ceil(fallbackPromptChars / 4),
    outputTokens: Math.ceil(fallbackOutputChars / 4),
  };
}

const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    reply: {
      type: 'STRING',
      description: 'Natural, warm reply in the target language matching the user CEFR level.',
    },
    translationDe: {
      type: 'STRING',
      description: 'Natural German translation of the reply.',
    },
    gentleTip: {
      type: 'OBJECT',
      nullable: true,
      description:
        'Optional gentle, encouraging correction in German only if the learner made a noticeable mistake or unnatural phrasing. Null if the sentence was already fine.',
      properties: {
        originalFragment: {
          type: 'STRING',
          description: 'Short phrase the learner wrote or said.',
        },
        naturalAlternative: {
          type: 'STRING',
          description: 'More natural phrasing in the target language.',
        },
        friendlyNote: {
          type: 'STRING',
          description: 'Brief, warm, stress-free explanation in German (1-2 short sentences).',
        },
      },
      required: ['naturalAlternative', 'friendlyNote'],
    },
    suggestions: {
      type: 'ARRAY',
      description: '2 to 3 short, easy possible replies in the target language so the learner never feels stuck.',
      items: {
        type: 'OBJECT',
        properties: {
          text: {type: 'STRING'},
          germanHint: {type: 'STRING'},
        },
        required: ['text', 'germanHint'],
      },
    },
  },
  required: ['reply', 'translationDe', 'suggestions'],
};

export async function sendTutorMessage(
  apiKey: string,
  profile: LearningProfile,
  history: ChatMessage[],
  userText: string
): Promise<GeminiTutorResponse> {
  const key = apiKey.trim();
  if (!key) {
    throw new Error('Bitte hinterlege zuerst deinen Google Gemini API-Key über die Ampel oben.');
  }

  const lang = LANGUAGES[profile.language];
  const level = CEFR_LEVELS.find((l) => l.id === profile.level) ?? CEFR_LEVELS[1];
  const scenario = SCENARIOS.find((s) => s.id === profile.scenario) ?? SCENARIOS[0];

  const systemInstruction = [
    `Du bist Parlo, ein besonders geduldiger, freundlicher und stressfreier Sprachpartner.`,
    `Zielsprache: ${lang.nameDe} (${lang.id}).`,
    `Dialekt- & Sprachregel: ${lang.promptDialectInstruction}`,
    `Niveau des Lernenden: ${level.label} (${level.description}). Passe Satzlänge und Wortschatz genau an dieses Niveau an.`,
    `Gesprächsszenario: ${scenario.label} — ${scenario.promptDe}`,
    `Wichtige Lernregeln:`,
    `1. Reagiere immer zuerst herzlich und inhaltlich auf das, was der Lernende gesagt hat, und stelle meist genau EINE lockere, einfache Anschlussfrage (1–3 kurze Sätze).`,
    `2. Wenn der Lernende auf Deutsch schreibt oder um Hilfe bittet, antworte beruhigend auf ${lang.nameDe} mit einfacher Formulierung und liefere eine liebevolle deutsche Übersetzung.`,
    `3. Verbessere GELEGENTLICH und sehr sanft: Nur wenn ein echter Fehler oder eine deutlich unnatürliche Formulierung vorliegt, fülle "gentleTip" mit einer freundlichen Alternative und kurzer deutscher Erklärung ohne erhobenen Zeigefinger. Wenn der Satz verständlich und passend war (auch bei Kleinigkeiten), setze "gentleTip" auf null.`,
    `4. Gib immer 2 bis 3 kurze, passende Antwortideen ("suggestions") auf ${lang.nameDe} mit kurzer deutscher Übersetzung, damit kein Gesprächsdruck entsteht.`,
  ].join('\n');

  // Keep last 12 turns for fast, focused dialogue
  const recentHistory = history
    .filter((m) => !m.isError)
    .slice(-12)
    .map((m) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{text: m.text}],
    }));

  const contents = [
    ...recentHistory,
    {
      role: 'user',
      parts: [{text: userText}],
    },
  ];

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-4-hydrogen:generateContent?key=${encodeURIComponent(key)}`,
    {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        systemInstruction: {
          parts: [{text: systemInstruction}],
        },
        contents,
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: RESPONSE_SCHEMA,
        },
      }),
    }
  );

  if (!response.ok) {
    const errBody = await response.json().catch(() => null);
    const msg = errBody?.error?.message || `HTTP ${response.status}`;
    if (response.status === 400 || response.status === 401 || response.status === 403) {
      throw new Error(`Gemini API-Key ungültig oder abgelehnt (${msg}). Bitte über die Ampel prüfen.`);
    }
    if (response.status === 429) {
      throw new Error('Gemini Kontingent kurzzeitig erreicht (429). Bitte einen Moment warten.');
    }
    throw new Error(`Gemini Fehler: ${msg}`);
  }

  const data = await response.json();
  const rawText: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Gemini hat eine leere Antwort zurückgegeben.');
  }

  const parsed = JSON.parse(rawText) as Omit<GeminiTutorResponse, 'tokenUsage'>;
  const promptCharCount =
    systemInstruction.length +
    recentHistory.reduce((sum, item) => sum + item.parts[0].text.length, 0) +
    userText.length;

  return {
    reply: parsed.reply ?? '',
    translationDe: parsed.translationDe ?? '',
    gentleTip: parsed.gentleTip ?? null,
    suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions.slice(0, 3) : [],
    tokenUsage: extractUsageMetadata(data, promptCharCount, rawText.length),
  };
}

export async function transcribeAudioWithGemini(
  apiKey: string,
  base64Audio: string,
  mimeType: string,
  profile: LearningProfile,
  onUsage?: (usage: GeminiTokenUsage) => void
): Promise<string> {
  const key = apiKey.trim();
  if (!key) {
    throw new Error('Gemini API-Key fehlt für Audio-Erkennung.');
  }

  const lang = LANGUAGES[profile.language];

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-4-hydrogen:generateContent?key=${encodeURIComponent(key)}`,
    {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  mimeType,
                  data: base64Audio,
                },
              },
              {
                text: `Transkribiere diese kurze Sprachaufnahme exakt so, wie sie gesprochen wurde. Erwartete Sprache ist ${lang.nameDe} (${lang.id}) oder Deutsch. Gib NUR den reinen erkannten Text zurück, ohne Anführungszeichen oder Zusatzkommentare. Wenn nichts verständlich ist, gib einen leeren String zurück.`,
              },
            ],
          },
        ],
      }),
    }
  );

  if (!response.ok) {
    const errBody = await response.json().catch(() => null);
    throw new Error(errBody?.error?.message || `Audio-Transkription fehlgeschlagen (${response.status})`);
  }

  const data = await response.json();
  const transcript = (data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '').trim();
  if (onUsage) {
    onUsage(extractUsageMetadata(data, 400, transcript.length));
  }
  return transcript;
}
