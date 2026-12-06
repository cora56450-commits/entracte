import { parseDayScript, parseFallbackScript } from '../engine/scriptParser';
import { IntroCardData, ParsedDayScript, ParsedFallbackData } from '../types/game';
import introCardsJson from './scripts/act1/intro_cards.json';

const dayModules = import.meta.glob('./scripts/act1/day*.txt', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const fallbackModules = import.meta.glob('./scripts/act1/fallback*.txt', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

let cachedDays: Record<number, ParsedDayScript> | null = null;
let cachedFallback: ParsedFallbackData | null = null;

export function getAct1Days(): Record<number, ParsedDayScript> {
  if (cachedDays) return cachedDays;
  const result: Record<number, ParsedDayScript> = {};
  for (const [path, raw] of Object.entries(dayModules)) {
    const fileName = path.split('/').pop() || path;
    const m = fileName.match(/^day0?(\d+)_/);
    if (!m) continue;
    const dayIndex = Number(m[1]);
    result[dayIndex] = parseDayScript(raw, dayIndex, fileName);
  }
  cachedDays = result;
  return result;
}

export function getAct1Fallback(): ParsedFallbackData {
  if (cachedFallback) return cachedFallback;
  const raw = Object.values(fallbackModules)[0] || '';
  cachedFallback = parseFallbackScript(raw);
  return cachedFallback;
}

export function getIntroCards(): Record<string, IntroCardData> {
  const map: Record<string, IntroCardData> = {};
  for (const c of introCardsJson.cards as IntroCardData[]) {
    map[c.id] = c;
  }
  return map;
}
