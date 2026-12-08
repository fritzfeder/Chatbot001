import {DailyTokenBucket, TokenUsageStore, UsagePeriodSummary} from '../types';

const USAGE_STORAGE_KEY = 'parlo_token_usage_v1';

// Gemini Flash-class reference pricing (Pay-as-you-go estimate, USD -> EUR ~0.92)
const INPUT_COST_PER_1M_EUR = 0.75 * 0.92; // ~0.69 EUR / 1M input tokens
const OUTPUT_COST_PER_1M_EUR = 3.75 * 0.92; // ~3.45 EUR / 1M output + thinking tokens

export function toLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getMondayKey(date = new Date()): string {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = copy.getDay(); // 0=Sun, 1=Mon...
  const diffToMonday = (day + 6) % 7;
  copy.setDate(copy.getDate() - diffToMonday);
  return toLocalDateKey(copy);
}

export function loadTokenUsage(): TokenUsageStore {
  try {
    const raw = localStorage.getItem(USAGE_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as TokenUsageStore;
  } catch {
    return {};
  }
}

export function saveTokenUsage(store: TokenUsageStore): void {
  try {
    localStorage.setItem(USAGE_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}

export function recordTokenUsage(
  store: TokenUsageStore,
  inputTokens: number,
  outputTokens: number
): TokenUsageStore {
  const safeIn = Math.max(0, Math.round(inputTokens));
  const safeOut = Math.max(0, Math.round(outputTokens));
  if (safeIn === 0 && safeOut === 0) return store;

  const key = toLocalDateKey();
  const prev: DailyTokenBucket = store[key] ?? {inputTokens: 0, outputTokens: 0, requests: 0};
  const next: TokenUsageStore = {
    ...store,
    [key]: {
      inputTokens: prev.inputTokens + safeIn,
      outputTokens: prev.outputTokens + safeOut,
      requests: prev.requests + 1,
    },
  };
  saveTokenUsage(next);
  return next;
}

export function resetTodayTokenUsage(store: TokenUsageStore): TokenUsageStore {
  const key = toLocalDateKey();
  if (!store[key]) return store;
  const next = {...store};
  delete next[key];
  saveTokenUsage(next);
  return next;
}

export function resetAllTokenUsage(): TokenUsageStore {
  const empty: TokenUsageStore = {};
  saveTokenUsage(empty);
  return empty;
}

export function estimateCostEur(inputTokens: number, outputTokens: number): number {
  return (
    (inputTokens / 1_000_000) * INPUT_COST_PER_1M_EUR +
    (outputTokens / 1_000_000) * OUTPUT_COST_PER_1M_EUR
  );
}

export function formatEurEstimate(eur: number): string {
  if (eur <= 0) return '0,00 €';
  if (eur < 0.01) {
    return `${eur.toFixed(4).replace('.', ',')} €`;
  }
  return `${eur.toFixed(2).replace('.', ',')} €`;
}

export function formatTokenCount(tokens: number): string {
  return tokens.toLocaleString('de-DE');
}

export function summarizeTokenUsage(store: TokenUsageStore): {
  today: UsagePeriodSummary;
  week: UsagePeriodSummary;
  year: UsagePeriodSummary;
} {
  const now = new Date();
  const todayKey = toLocalDateKey(now);
  const mondayKey = getMondayKey(now);
  const yearPrefix = `${now.getFullYear()}-`;

  const makeEmpty = (): UsagePeriodSummary => ({
    inputTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
    requests: 0,
    estimatedCostEur: 0,
  });

  const today = makeEmpty();
  const week = makeEmpty();
  const year = makeEmpty();

  const addBucket = (target: UsagePeriodSummary, bucket: DailyTokenBucket) => {
    target.inputTokens += bucket.inputTokens;
    target.outputTokens += bucket.outputTokens;
    target.totalTokens += bucket.inputTokens + bucket.outputTokens;
    target.requests += bucket.requests;
  };

  for (const [dateKey, bucket] of Object.entries(store)) {
    if (!bucket) continue;
    if (dateKey === todayKey) {
      addBucket(today, bucket);
    }
    if (dateKey >= mondayKey && dateKey <= todayKey) {
      addBucket(week, bucket);
    }
    if (dateKey.startsWith(yearPrefix) && dateKey <= todayKey) {
      addBucket(year, bucket);
    }
  }

  today.estimatedCostEur = estimateCostEur(today.inputTokens, today.outputTokens);
  week.estimatedCostEur = estimateCostEur(week.inputTokens, week.outputTokens);
  year.estimatedCostEur = estimateCostEur(year.inputTokens, year.outputTokens);

  return {today, week, year};
}
