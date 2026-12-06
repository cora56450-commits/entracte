import { ApiSettings, GameState, PlayPreferences, SaveSlotData } from '../types/game';
import { DEFAULT_CONFIG } from '../data/defaultConfig';

const API_STORAGE_KEY = 'entracte_api_settings_v2';
const PREFS_STORAGE_KEY = 'entracte_play_prefs_v1';
const SAVES_STORAGE_KEY = 'entracte_save_slots_v2';
const GALLERY_STORAGE_KEY = 'mujian_gallery';
const LEGACY_META_KEY = 'entracte_gallery_meta_v2';
const READ_LINES_KEY = 'mujian_read_lines';
const CHOSEN_CHOICES_KEY = 'mujian_chosen_choices';

export interface GalleryMeta {
  seenCgs: string[];
  seenBgs: string[];
  demoCompleted: boolean;
}

export const DEFAULT_PREFS: PlayPreferences = {
  textSpeed: 'fast',
  autoIntervalSec: 2.0,
  bgmVolume: 70,
  seVolume: 55,
  skipRead: true,
};

export function loadApiSettings(): ApiSettings {
  try {
    const raw = localStorage.getItem(API_STORAGE_KEY) || localStorage.getItem('entracte_api_settings_v1');
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ApiSettings>;
      return {
        baseUrl: parsed.baseUrl || DEFAULT_CONFIG.apiDefaults.baseUrl,
        model: parsed.model || DEFAULT_CONFIG.apiDefaults.model,
        apiKey: parsed.apiKey || '',
        testedOk: Boolean(parsed.testedOk && parsed.apiKey),
        lastTestedAt: parsed.lastTestedAt,
        lastLatencyMs: parsed.lastLatencyMs,
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    baseUrl: DEFAULT_CONFIG.apiDefaults.baseUrl,
    model: DEFAULT_CONFIG.apiDefaults.model,
    apiKey: '',
    testedOk: false,
  };
}

export function saveApiSettings(settings: ApiSettings): void {
  try {
    localStorage.setItem(API_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function loadPlayPreferences(): PlayPreferences {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (raw) return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<PlayPreferences>) };
  } catch {
    // ignore
  }
  return DEFAULT_PREFS;
}

export function savePlayPreferences(prefs: PlayPreferences): void {
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

export function loadAllSaveSlots(): Record<string, SaveSlotData> {
  try {
    const raw = localStorage.getItem(SAVES_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Record<string, SaveSlotData>;
  } catch {
    // ignore
  }
  return {};
}

export type SaveSlotId = 'auto' | 'slot1' | 'slot2' | 'slot3' | 'premiere_curtain';

export function saveToSlot(slotId: SaveSlotId, state: GameState, locationName?: string): void {
  const all = loadAllSaveSlots();
  const slotLabelMap: Record<string, string> = {
    morning: '晨',
    afternoon: '午后',
    night: '夜',
  };
  const bgToLocation: Record<string, string> = {
    bg01: '小剧场舞台',
    bg02: '小剧场观众席',
    bg03: '空剧场',
    backstage: '后台',
    aunt_apartment: '姑母套间',
    gallery: '宫中长廊',
    hall_of_mirrors: '镜厅',
    card_room: '牌局厅',
    supper_room: '夜宵小厅',
    lucien_apartment: '吕西安套间',
  };
  all[slotId] = {
    slotId,
    savedAt: Date.now(),
    dayIndex: state.dayIndex,
    dateLabel: `${state.dayMeta.date.slice(5).replace('-', '月')}日`,
    slotLabel: slotLabelMap[state.currentSlot] || '幕间',
    locationName: locationName || bgToLocation[state.bg] || '凡尔赛宫',
    bg: state.bg,
    familyName: state.profile.familyName || '未登记',
    clap: state.stats.clap,
    stamina: state.stats.stamina,
    state: structuredClone(state),
  };
  try {
    localStorage.setItem(SAVES_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // ignore
  }
}

export function deleteSaveSlot(slotId: string): void {
  const all = loadAllSaveSlots();
  delete all[slotId];
  try {
    localStorage.setItem(SAVES_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // ignore
  }
}

export function hasAnySave(): boolean {
  const all = loadAllSaveSlots();
  return Object.keys(all).length > 0;
}

export function loadGalleryMeta(): GalleryMeta {
  try {
    const raw = localStorage.getItem(GALLERY_STORAGE_KEY) || localStorage.getItem(LEGACY_META_KEY);
    if (raw) return JSON.parse(raw) as GalleryMeta;
  } catch {
    // ignore
  }
  return { seenCgs: [], seenBgs: [], demoCompleted: false };
}

export function recordGalleryUnlock(update: { cg?: string; bg?: string; demoCompleted?: boolean }): void {
  const meta = loadGalleryMeta();
  if (update.cg && !meta.seenCgs.includes(update.cg)) {
    meta.seenCgs.push(update.cg);
  }
  if (update.bg && update.bg !== 'black' && update.bg !== 'title' && !meta.seenBgs.includes(update.bg)) {
    meta.seenBgs.push(update.bg);
  }
  if (update.demoCompleted) {
    meta.demoCompleted = true;
  }
  try {
    localStorage.setItem(GALLERY_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // ignore
  }
}

export function loadReadLines(): Set<string> {
  try {
    const raw = localStorage.getItem(READ_LINES_KEY);
    if (raw) return new Set(JSON.parse(raw) as string[]);
  } catch {
    // ignore
  }
  return new Set();
}

export function markLineAsRead(lineKey?: string): void {
  if (!lineKey) return;
  const set = loadReadLines();
  if (set.has(lineKey)) return;
  set.add(lineKey);
  try {
    localStorage.setItem(READ_LINES_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // ignore
  }
}

export function loadChosenChoices(): Set<string> {
  try {
    const raw = localStorage.getItem(CHOSEN_CHOICES_KEY);
    if (raw) return new Set(JSON.parse(raw) as string[]);
  } catch {
    // ignore
  }
  return new Set();
}

export function markChoiceAsChosen(choiceKey?: string): void {
  if (!choiceKey) return;
  const set = loadChosenChoices();
  if (set.has(choiceKey)) return;
  set.add(choiceKey);
  try {
    localStorage.setItem(CHOSEN_CHOICES_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // ignore
  }
}
