export type CharacterId =
  | 'lucien'
  | 'octave'
  | 'guy'
  | 'hortense'
  | 'aunt_boirose'
  | 'baptiste'
  | 'ninon'
  | 'pompadour'
  | 'marcelin'
  | 'dupont'
  | 'leboeuf'
  | 'player';

export type LoveInterestId = 'lucien' | 'octave' | 'guy';

export type LocationId =
  | 'aunt_apartment'
  | 'backstage'
  | 'theatre'
  | 'gallery'
  | 'card_room'
  | 'hall_of_mirrors'
  | 'supper_room';

export type SlotType = 'morning' | 'afternoon' | 'night';

export type OriginProvince = '加斯科涅' | '布列塔尼' | '勃艮第' | '普罗旺斯' | '诺曼底';
export type TalentType = '金嗓子' | '过目不忘' | '天生舞步' | '厚脸皮';
export type GenderOption = '女' | '扶他';

export type FanGestureName =
  | '合扇点唇'
  | '扇子敲掌心两下'
  | '全开扇遮脸'
  | '扇尖指门'
  | '半开扇在胸前慢摇'
  | '递出扇柄';

export type MoodName =
  | '平静'
  | '笑'
  | '窘'
  | '冷'
  | '动容'
  | '恼'
  | '甜笑'
  | '严厉'
  | '得意'
  | '絮叨'
  | '兴奋'
  | '担心'
  | '温和'
  | '打盹'
  | '记账'
  | '发誓';

// Love interests: trust + special; Supporting cast: affection
export interface CharacterRelationStats {
  trust?: number;
  special?: number;
  affection?: number;
}

export interface IntroCardData {
  id: string;
  name: string;
  name_fr: string;
  role: string;
  who: string;
  quote_by: string;
  quote: string;
  trigger: string;
}

export interface PortraitConfig {
  name: string;
  fullName: string;
  src: string;
  width: number;
  height: number;
  scale: number;
  headTopInImage: number;
  screenHeadTop: number;
  heightCm: number;
  specialName: string;
  roleTitle: string;
  loveInterest: boolean;
  isSilhouette?: boolean;
}

export interface LocationConfig {
  id: LocationId;
  name: string;
  subtitle: string;
  bg: string;
  mapX: number;
  mapY: number;
  pin: string;
  group: '后台组' | '宫中组' | '私下组';
}

export interface GameConfig {
  /** per-CG framing when the important part sits behind the dialogue box: zoom ≥ 1, anchors 0..1
   *  (0 = keep the left/top edge, 1 = keep the right/bottom edge) */
  cgFraming?: Record<string, { zoom: number; anchorX?: number; anchorY?: number }>;
  apiDefaults: {
    baseUrl: string;
    model: string;
    timeoutMs: number;
  };
  initialStats: {
    clap: number;
    talent: number;
    stamina: number;
    money: number;
    almondCandy: number;
    characters: Record<string, CharacterRelationStats>;
  };
  limits: {
    statMin: number;
    statMax: number;
    staminaLowThreshold: number;
    freeTalkMaxTurns: number;
    deltaPerTurnMin: number;
    deltaPerTurnMax: number;
    deltaPerSessionMin: number;
    deltaPerSessionMax: number;
    maxMemoriesPerChar: number;
    wardrobeRepeatLimit: number;
    wardrobeRepeatClapPenalty: number;
    morningTrainTalentGain: number;
    morningTrainStaminaCost: number;
    morningRestStaminaGain: number;
    nightSleepStaminaGain: number;
    /** Cora 12/07: a night talk eases the day a little (sleeping still gives the most). */
    nightTalkStaminaGain?: number;
    /** Cora 12/07 (测试记录5 任务11-4): after a fixed night event, the night still rests a little */
    nightEventStaminaGain?: number;
  };
  clapTiers: Array<{ min: number; max: number; label: string; desc: string }>;
  minigames: {
    gradeThresholds: { S: number; A: number; B: number; C: number };
    clap: Record<string, number>;
    sing: {
      tutorialNotes: number;
      level1Notes: number;
      level2Notes: number;
      scalesNotes: number;
      perfectMs: number;
      goodMs: number;
      goldenVoiceMultiplier: number;
    };
    lines: {
      memorizeSec: number;
      goldenMemorySec: number;
      sentenceLimitSec: number;
      prompterLimitSec: number;
      tutorialCount: number;
      level1Count: number;
      level2Count: number;
      prompterCount: number;
    };
    dance: {
      tutorialMeasures: number;
      level1Measures: number;
      level2Measures: number;
      soloMeasures: number;
      level1Faults: number;
      level2Faults: number;
      naturalDanceExtraFault: number;
    };
    improv: {
      timeSec: number;
      thickSkinSec: number;
    };
    cavagnole: {
      rounds: number;
      payoutMultiplier: number;
    };
  };
  portraits: {
    referenceWidth: number;
    referenceHeight: number;
    dialogCenterPct: number;
    duoOffsetPct: number;
    characters: Record<string, PortraitConfig>;
  };
  locations: Record<string, LocationConfig>;
}

export interface ApiSettings {
  baseUrl: string;
  model: string;
  apiKey: string;
  testedOk: boolean;
  lastTestedAt?: number;
  lastLatencyMs?: number;
}

export interface PlayPreferences {
  textSpeed: 'slow' | 'normal' | 'fast';
  autoIntervalSec: number;
  bgmVolume: number;
  seVolume: number;
  skipRead: boolean;
}

export interface PlayerProfile {
  firstName: string;
  familyName: string;
  age: number;
  gender: GenderOption;
  origin: OriginProvince;
  talent: TalentType;
  appearance: string;
  personality: string;
  extraNote?: string;
}

export interface EvidenceEntry {
  id: string;
  title: string;
  description: string;
  updates: string[];
  linkedTo?: { targetId: string; reason: string }[];
  obtainedDay?: string;
}

export interface InventoryItem {
  name: string;
  count: number;
}

export interface WardrobeOutfit {
  id: string;
  name: string;
  description: string;
  tag: string;
  owned: boolean;
  usedCountAct1: number;
}

export interface RumorItem {
  dayDate: string;
  backstage: string;
  fan: string;
}

export interface LetterEntry {
  id: string;
  title: string;
  body: string;
  playerReply?: string;
  motherNextOpening?: string;
}

export interface FreeTalkTurn {
  speaker: 'player' | 'npc' | 'narration';
  text: string;
  action?: string;
  fan?: string;
  mood?: MoodName;
  thought?: string;
  deltaSummary?: string;
  isFallback?: boolean;
  /** Stat change this NPC reply caused (after session clamping); used by the floating note and 今夜所得 card. */
  delta?: { trust?: number; special?: number; affection?: number };
  /** The 【块2b】 farewell line closing the talk. */
  isFarewell?: boolean;
}

export interface DayMeta {
  act: number;
  date: string;
  weekday: string;
  countdown: number;
  weather: string;
  title: string;
}

export interface ChoiceOption {
  text: string;
  target: string;
  require?: string;
  effects?: string[];
  originalIndex?: number;
  choiceKey?: string;
}

export interface QuizQuestion {
  prompt: string;
  options: Array<{
    text: string;
    isCorrect: boolean;
    rightFeedback?: string;
    wrongFeedback?: string;
  }>;
}

export interface AccidentEntry {
  id: string;
  description: string;
}

export type ScriptNode =
  | { type: 'day_meta'; meta: DayMeta }
  | { type: 'skip_note'; text: string }
  | { type: 'label'; name: string }
  | { type: 'bg'; id: string; fadeSeconds?: number }
  | { type: 'bgm'; name: string }
  | { type: 'se'; text: string }
  | { type: 'scene_title'; top: string; bottom: string }
  | { type: 'show'; charId: string; mood: string; position: 'left' | 'center' | 'right'; distance?: 'far' }
  | { type: 'hide'; charId: string }
  | { type: 'hide_all' }
  /** marks a fixed night event (no 「回房睡觉」): the next morning gives nightEventStaminaGain */
  | { type: 'night_event' }
  | { type: 'cg'; id: string; hold: boolean }
  | { type: 'cg_end' }
  | { type: 'dialogue'; speaker: string; text: string; isNarration: boolean; isHint: boolean; lineKey?: string }
  | { type: 'choice'; options: ChoiceOption[] }
  | { type: 'jump'; target: string }
  | { type: 'jump_by_highest_special'; targets: [string, string, string] }
  | { type: 'if'; condition: string }
  | { type: 'elif'; condition: string }
  | { type: 'else' }
  | { type: 'endif' }
  | { type: 'stat'; expressions: string[]; raw: string }
  | { type: 'flag'; name: string }
  | { type: 'item_get'; name: string; count: number }
  | { type: 'register'; hint: string }
  | { type: 'slot'; slot: 'morning' | 'night' }
  | { type: 'map'; open: LocationId[]; tutorial: boolean }
  | { type: 'map_free' }
  | { type: 'event_on_map'; location: LocationId; mode: 'once' | 'first_visit'; target: string }
  | { type: 'show_note'; id: string; lines: string[] }
  | { type: 'playbill'; lines: string[] }
  | { type: 'minigame'; kind: 'sing' | 'dance' | 'lines' | 'improv' | 'cavagnole'; params: Record<string, string> }
  | { type: 'minigame_chain'; id: string; parts: Array<'sing' | 'dance' | 'lines'>; difficulty: 'easy' | 'normal'; accidentRandom: boolean }
  | { type: 'accident_pool'; accidents: AccidentEntry[] }
  | { type: 'minigame_chain_resume' }
  | { type: 'quiz'; name: string; questions: QuizQuestion[] }
  | { type: 'fan_teach'; gesture: FanGestureName }
  | { type: 'fan_learn'; gesture: FanGestureName }
  | { type: 'fan_quiz' }
  | { type: 'fan_show'; charId: string; gesture: FanGestureName }
  | { type: 'free_talk'; charId: string; location: LocationId; openerDone: boolean }
  | { type: 'free_talk_choice'; options: string[]; location: LocationId }
  | { type: 'after_free_talk' }
  | { type: 'evidence_open' }
  | { type: 'evidence_add'; id: string; title: string; description: string }
  | { type: 'evidence_update'; id: string; text: string }
  | { type: 'evidence_link'; id1: string; id2: string; reason: string }
  | { type: 'rumor'; backstage: string; fan: string }
  | { type: 'letter'; id: string; lines: string[] }
  | { type: 'letter_reply'; id: string; hint: string }
  | { type: 'matchmaker_list'; act: number; lines: string[] }
  | { type: 'premiere_result'; lines: string[] }
  | { type: 'unlock'; charId: string; layer: string }
  | { type: 'note'; text: string };

export interface ParsedDayScript {
  dayIndex: number;
  fileName: string;
  meta: DayMeta;
  nodes: ScriptNode[];
  labels: Record<string, number>;
}

export interface FallbackMiniChoice {
  openerLines: Array<{ speaker: string; text: string; isNarration: boolean }>;
  options: Array<{
    text: string;
    target: string;
    require?: string;
    effects?: string[];
  }>;
  branches: Record<string, Array<{ speaker: string; text: string; isNarration: boolean }>>;
}

export interface ImprovFallbackEntry {
  event: string;
  prompt: string;
  options: Array<{
    text: string;
    grade: '妙' | '可' | '砸';
    reactionSpeaker: string;
    reactionText: string;
    isNarration: boolean;
  }>;
}

export interface ParsedFallbackData {
  openers: Record<string, Record<string, Array<Array<{ speaker: string; text: string; isNarration: boolean }>>>>;
  replies: Record<string, Record<string, Array<Array<{ speaker: string; text: string; isNarration: boolean }>>>>;
  leaves: Record<string, Array<string>>;
  minis: Record<string, FallbackMiniChoice>;
  improvFallbacks: Record<string, ImprovFallbackEntry>;
  letterFallbacks: Record<'报喜' | '报忧' | '撒谎', string>;
  rumorPool: Array<{ backstage: string; fan: string }>;
  apiErrorLines: Array<{ text: string; isHint: boolean }>;
}

export interface PortraitOnStage {
  charId: string;
  mood: MoodName;
  position: 'left' | 'center' | 'right';
  distance?: 'far';
}

export interface MinigameRuntimeResult {
  grade: 'S' | 'A' | 'B' | 'C' | '妙' | '可' | '砸';
  percent?: number;
  clap: number;
  /** dance: missteps this round (for lines like 「你踩错了{minigame.misses_zh}次」) */
  misses?: number;
  win?: boolean;
  betWonDelta?: number;
  summaryText?: string;
  statsText?: string;
}

export interface MinigameChainState {
  id: string;
  parts: Array<'sing' | 'dance' | 'lines'>;
  currentIndex: number;
  difficulty: 'easy' | 'normal';
  accidentRandom: boolean;
  accidentTriggered: boolean;
  totalClap: number;
  percentages: number[];
  accidents: AccidentEntry[];
}

export type ScreenMode = 'title' | 'playing' | 'demo_end';

export interface ActiveSlotState {
  slot: 'morning' | 'night';
  openLocations: LocationId[];
  tutorial: boolean;
  mapEvents: Record<string, { mode: 'once' | 'first_visit'; target: string }>;
  visitedInSlot: string[];
  resumeIp: number;
  presentByLocation: Record<string, string[]>;
}

export interface GameState {
  screen: ScreenMode;
  dayIndex: number;
  ip: number;
  dayMeta: DayMeta;
  currentSlot: SlotType;
  todayEventSummary: string;
  morningDone: boolean;

  profile: PlayerProfile;
  role: string;
  roleRow: number;

  stats: {
    clap: number;
    talent: number;
    stamina: number;
    money: number;
    talentCosts: Array<{ attr: string; delta: number; note: string }>;
    characters: Record<string, CharacterRelationStats>;
  };

  flags: Record<string, boolean | string | number>;
  vars: Record<string, string | number | boolean>;
  items: InventoryItem[];
  knownFans: FanGestureName[];
  evidenceOpen: boolean;
  evidence: EvidenceEntry[];
  unlockedLayers: Record<string, string[]>;
  memories: Record<string, Array<{ date: string; title: string; text: string }>>;
  recentTopics: Record<string, string[]>; // charId -> last 2 sessions' topic ids (e.g. up to 6)

  seenIntroCards: string[];
  pendingIntroCards: string[];

  wardrobe: WardrobeOutfit[];
  currentOutfitId: string;
  lastOutfitPenaltyNote?: string;
  /** a stamina change made by the script, shown once as a toast and then cleared */
  pendingStatToast?: string;

  rumors: RumorItem[];
  letters: LetterEntry[];
  matchmakerList?: string[];
  talkedToday: string[];
  triggeredOnceEvents: string[];
  visitedLocationsEver: string[];

  bg: string;
  bgm: string;
  portraits: PortraitOnStage[];
  cg: { id: string; hold: boolean } | null;
  currentLabel?: string;
  currentQuoteCouplet: { top: string; bottom: string } | null;
  sceneTitle: { top: string; bottom: string } | null;
  skipNote: string | null;
  recentLine: { speaker: string; text: string; isNarration: boolean; isHint: boolean; se?: string; lineKey?: string } | null;
  endingPlaybillLines?: string[];
  logHistory: Array<{ day: number; speaker: string; text: string; isNarration?: boolean }>;

  pendingChoice: ChoiceOption[] | null;
  pendingRegister: { hint: string } | null;
  pendingNote: { id: string; lines: string[] } | null;
  pendingPlaybill: { lines: string[] } | null;
  pendingQuiz: { name: string; questions: QuizQuestion[]; currentQ: number; correctCount: number; feedback: string | null } | null;
  pendingMinigame: {
    kind: 'sing' | 'dance' | 'lines' | 'improv' | 'cavagnole';
    params: Record<string, string>;
    difficulty: 'easy' | 'normal';
  } | null;
  pendingRumor: { backstage: string; fan: string } | null;
  pendingLetter: { id: string; lines: string[] } | null;
  pendingLetterReply: { id: string; hint: string } | null;
  pendingMatchmaker: { act: number; lines: string[] } | null;
  pendingPremiereResult: { lines: string[] } | null;
  pendingFanTip: { charId: string; gesture: FanGestureName } | null;

  activeSlot: ActiveSlotState | null;
  showScheduleHub: boolean;
  mapFreeOpen: boolean;
  mapFreeResumeIp: number | null;

  freeTalkChoice: { options: string[]; location: LocationId; resumeIp: number } | null;
  freeTalkSession: {
    charId: string;
    location: LocationId;
    turnsLeft: number;
    maxTurns: number;
    drawnTopics: string[];
    history: FreeTalkTurn[];
    sessionDelta: { trust: number; special: number; affection: number };
    consecutiveFailures: number;
    latestMood: MoodName;
    latestThought?: string;
    ended: boolean;
    endReason?: string;
    resumeIp: number;
    /** He speaks first: the overlay asks the API for an opening line, falling back to openerFallback. */
    awaitingOpener?: boolean;
    openerFallback?: FreeTalkTurn[];
    /** started from the night map: finishing it restores a little stamina */
    nightTalk?: boolean;
  } | null;

  chainState: MinigameChainState | null;
  chainResumeIp: number | null;
  lastMinigame: MinigameRuntimeResult;
  lastQuizCorrect: number;
  lastChainClap: number;
}

export interface SaveSlotData {
  slotId: string;
  savedAt: number;
  dayIndex: number;
  dateLabel: string;
  slotLabel: string;
  locationName: string;
  bg: string;
  familyName: string;
  clap: number;
  stamina: number;
  state: GameState;
}
