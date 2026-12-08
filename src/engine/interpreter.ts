import {
  FanGestureName,
  GameConfig,
  GameState,
  LocationId,
  MoodName,
  ParsedDayScript,
  PlayerProfile,
  PortraitOnStage,
  WardrobeOutfit,
} from '../types/game';
import { applyStatExpression, evaluateCondition, interpolateText, resolveCharId } from './conditionEval';

export const FAN_GESTURES: Array<{
  name: FanGestureName;
  shortLabel: string;
  icon: string;
  meaning: string;
  howToLearn: string;
}> = [
  {
    name: '合扇点唇',
    shortLabel: '合扇点唇',
    icon: './assets/ui/parts/ui_fan_shh.png',
    meaning: '嘘——台上正在唱，不要出声。',
    howToLearn: '第 2 天排练时，奥尔唐丝会教你',
  },
  {
    name: '扇子敲掌心两下',
    shortLabel: '敲掌心',
    icon: './assets/ui/parts/ui_fan_tap.png',
    meaning: '该你上场了。',
    howToLearn: '第 2 天排练时，奥尔唐丝会教你',
  },
  {
    name: '全开扇遮脸',
    shortLabel: '全开遮脸',
    icon: './assets/ui/parts/ui_fan_hide.png',
    meaning: '我在笑，别看我。',
    howToLearn: '第 2 天排练时，奥尔唐丝会教你',
  },
  {
    name: '扇尖指门',
    shortLabel: '扇尖指门',
    icon: './assets/ui/parts/ui_fan_door.png',
    meaning: '出去说话。',
    howToLearn: '晨或夜去剧场、后台走走，留意别人怎么打扇',
  },
  {
    name: '半开扇在胸前慢摇',
    shortLabel: '胸前慢摇',
    icon: './assets/ui/parts/ui_fan_listen.png',
    meaning: '我在听，接着说。',
    howToLearn: '晨或夜去长廊、镜厅走走，留意别人怎么打扇',
  },
  {
    name: '递出扇柄',
    shortLabel: '递出扇柄',
    icon: './assets/ui/parts/ui_fan_handle.png',
    meaning: '快替我解围！',
    howToLearn: '首演之夜，自然会懂',
  },
];

export const INITIAL_WARDROBE: WardrobeOutfit[] = [
  {
    id: 'outfit_old_provence',
    name: '外省旧浅灰亚麻裙',
    description: '从家乡带来的日常长裙，洗得发白，胜在耐寒不怕蹭灰。',
    tag: '朴素',
    owned: true,
    usedCountAct1: 0,
  },
  {
    id: 'outfit_rose_taffeta',
    name: '玫瑰粉塔夫绸日装',
    description: '姑母压箱底改窄给你的轻便裙装，领口滚着一道米白蕾丝。',
    tag: '体面',
    owned: true,
    usedCountAct1: 0,
  },
  {
    id: 'outfit_ivory_silk',
    name: '象牙白丝缎晚礼裙',
    description: '姑母咬牙置办的正式场合长裙，脚灯一照像沾了奶油光。',
    tag: '礼服',
    owned: true,
    usedCountAct1: 0,
  },
  {
    id: 'outfit_blue_velvet',
    name: '鸽灰蓝天鹅绒斗篷裙',
    description: '冬夜穿行在冰冷的大理石走廊里最稳妥的一身。',
    tag: '夜行',
    owned: true,
    usedCountAct1: 0,
  },
];

export function createInitialProfile(): PlayerProfile {
  return {
    firstName: '玛德莱娜',
    familyName: '瓦卢瓦',
    age: 18,
    gender: '女',
    origin: '普罗旺斯',
    talent: '金嗓子',
    appearance: '雀斑，笑起来先眯眼',
    personality: '嘴硬，心软',
  };
}

export function createInitialGameState(config: GameConfig, day1: ParsedDayScript): GameState {
  const charsCopy: GameState['stats']['characters'] = {};
  for (const [k, v] of Object.entries(config.initialStats.characters)) {
    charsCopy[k] = { ...v };
  }
  return {
    screen: 'playing',
    dayIndex: 1,
    ip: 0,
    dayMeta: { ...day1.meta },
    currentSlot: 'afternoon',
    todayEventSummary: '初抵凡尔赛小剧场，参与读本与选角。',
    morningDone: false,
    profile: createInitialProfile(),
    role: '待定',
    roleRow: 3,
    stats: {
      clap: config.initialStats.clap,
      talent: config.initialStats.talent,
      stamina: config.initialStats.stamina,
      money: config.initialStats.money,
      talentCosts: [],
      characters: charsCopy,
    },
    flags: {},
    vars: {},
    items: [{ name: '杏仁糖', count: config.initialStats.almondCandy ?? 3 }],
    knownFans: [],
    evidenceOpen: false,
    evidence: [],
    unlockedLayers: {},
    memories: {},
    recentTopics: {},
    seenIntroCards: [],
    pendingIntroCards: [],
    wardrobe: INITIAL_WARDROBE.map((o) => ({ ...o })),
    currentOutfitId: 'outfit_rose_taffeta',
    rumors: [],
    letters: [],
    talkedToday: [],
    triggeredOnceEvents: [],
    visitedLocationsEver: [],
    bg: 'black',
    bgm: 'none',
    portraits: [],
    cg: null,
    currentQuoteCouplet: { top: '金粉落满肩', bottom: '心事藏扇底' },
    sceneTitle: null,
    skipNote: null,
    recentLine: null,
    logHistory: [],
    pendingChoice: null,
    pendingRegister: null,
    pendingNote: null,
    pendingPlaybill: null,
    pendingQuiz: null,
    pendingMinigame: null,
    pendingRumor: null,
    pendingLetter: null,
    pendingLetterReply: null,
    pendingMatchmaker: null,
    pendingPremiereResult: null,
    pendingFanTip: null,
    activeSlot: null,
    showScheduleHub: false,
    mapFreeOpen: false,
    mapFreeResumeIp: null,
    freeTalkChoice: null,
    freeTalkSession: null,
    chainState: null,
    chainResumeIp: null,
    lastMinigame: { grade: 'B', clap: 1 },
    lastQuizCorrect: 0,
    lastChainClap: 0,
  };
}

/**
 * Who is where in a free slot. Each person gets ONE place per slot (测试记录3 · 二-2): every person has an
 * ordered list of preferred places for that day/slot and stands at the first one that is open today.
 * Each location's list is then derived from that, so nobody can appear in two places at once.
 */
export function getCharacterPlacementsForSlot(
  dayIndex: number,
  slot: 'morning' | 'night',
  openLocations: LocationId[]
): Record<string, LocationId> {
  const open = new Set(openLocations);
  const prefs: Array<[string, LocationId[]]> = [];
  const d = dayIndex;

  if (d === 1 && slot === 'night') {
    prefs.push(['aunt_boirose', ['aunt_apartment']], ['ninon', ['aunt_apartment']], ['lucien', ['backstage']]);
  } else if (slot === 'morning') {
    prefs.push(
      ['aunt_boirose', ['aunt_apartment', 'card_room']],
      ['ninon', ['aunt_apartment']],
      ['lucien', ['hall_of_mirrors', ...(d % 2 === 0 ? (['backstage', 'gallery'] as LocationId[]) : (['gallery', 'backstage'] as LocationId[]))]],
      ['hortense', ['backstage']],
      ['baptiste', d % 2 === 0 ? ['theatre', 'backstage'] : ['backstage', 'theatre']],
      ['octave', ['theatre']],
      ['guy', ['gallery']]
    );
  } else {
    prefs.push(
      ['aunt_boirose', d === 5 ? ['card_room', 'aunt_apartment'] : ['aunt_apartment']],
      ['ninon', ['aunt_apartment']],
      ['guy', d === 4 ? ['backstage'] : d >= 6 ? ['theatre', 'gallery'] : ['gallery']],
      ['octave', d >= 6 ? ['theatre', 'backstage'] : d === 4 ? ['hall_of_mirrors', 'theatre'] : ['backstage', 'hall_of_mirrors']],
      ['hortense', d === 4 ? ['theatre'] : d >= 6 ? ['backstage'] : ['backstage', 'theatre']],
      ['baptiste', d >= 6 ? [] : ['theatre']],
      ['lucien', d === 5 ? ['card_room', 'hall_of_mirrors', 'gallery'] : ['hall_of_mirrors', 'gallery']]
    );
  }

  const placed: Record<string, LocationId> = {};
  for (const [charId, places] of prefs) {
    const loc = places.find((p) => open.has(p));
    if (loc) placed[charId] = loc;
  }
  return placed;
}

export function getPresentCharactersForSlot(
  dayIndex: number,
  slot: 'morning' | 'night',
  openLocations: LocationId[]
): Record<string, string[]> {
  const map: Record<string, string[]> = {};
  for (const loc of openLocations) map[loc] = [];
  const placed = getCharacterPlacementsForSlot(dayIndex, slot, openLocations);
  for (const [charId, loc] of Object.entries(placed)) map[loc].push(charId);
  return map;
}

function findMatchingBranchEnd(nodes: ParsedDayScript['nodes'], startIp: number, stopAtElifOrElse: boolean): number {
  let depth = 0;
  let idx = startIp;
  while (idx < nodes.length) {
    const n = nodes[idx];
    if (n.type === 'if') {
      depth++;
    } else if (n.type === 'endif') {
      if (depth === 0) return idx;
      depth--;
    } else if (stopAtElifOrElse && depth === 0 && (n.type === 'elif' || n.type === 'else')) {
      return idx;
    }
    idx++;
  }
  return idx;
}

function findSlotResumeIp(
  day: ParsedDayScript,
  afterHeaderIp: number,
  mapEvents: Record<string, { mode: 'once' | 'first_visit'; target: string }>
): number {
  if (Object.keys(mapEvents).length === 0) {
    return afterHeaderIp;
  }
  for (const cand of ['序章_收尾', '夜_收尾', '夜_结算', '家书']) {
    if (cand in day.labels && day.labels[cand] >= afterHeaderIp) {
      return day.labels[cand];
    }
  }
  return afterHeaderIp;
}

function getTodaySummary(dayIndex: number, metaTitle: string): string {
  const summaries: Record<number, string> = {
    1: '读本日与选角登记，初见贝尔米洛公爵、克拉韦尔先生与火枪手居伊。',
    2: '第一次分段排练：舞步、台词与奥尔唐丝教授前三个扇语。',
    3: '礼仪课：贝尔米洛公爵演牧羊人临终戏超拍，并教宫廷屈膝与借出象牙扇。',
    4: '第一首讽刺小调钉在布景片后，唱段排练后开启证物册。',
    5: '天赋日专项训练，午后居伊注意到你的随身小本子，夜里王后宫中牌局。',
    6: '杜蓬太太试装记账，云车彩排卡住，猫「国王」睡在云上，即兴救场。',
    7: '雪天短排练，夜里可选择留在空剧场至午夜后。',
    8: '全剧彩排与蓬帕杜夫人亲临，台词本里夹了针对新人的第二首小调。',
    9: '《迷途的爱神》首演之夜，幕间意外救场、谢幕夜宵与第一封家书。',
  };
  return summaries[dayIndex] || metaTitle;
}

const SPEAKER_TO_INTRO_ID: Record<string, string> = {
  布瓦罗兹夫人: 'aunt_boirose',
  奥尔唐丝: 'hortense',
  巴蒂斯特: 'baptiste',
  妮农: 'ninon',
  蓬帕杜夫人: 'pompadour',
};

/**
 * Close the front intro card. When it was the last one queued, resume the script:
 * the node that queued the cards returned early, so nothing else would advance it.
 */
export function dismissIntroCard(
  inputState: GameState,
  days: Record<number, ParsedDayScript>,
  config: GameConfig
): GameState {
  if (inputState.pendingIntroCards.length === 0) return inputState;
  const [dismissedId, ...rest] = inputState.pendingIntroCards;
  const seen = inputState.seenIntroCards.includes(dismissedId)
    ? inputState.seenIntroCards
    : [...inputState.seenIntroCards, dismissedId];
  const next: GameState = { ...inputState, seenIntroCards: seen, pendingIntroCards: rest };
  return rest.length === 0 ? advanceScript(next, days, config) : next;
}

export function advanceScript(
  inputState: GameState,
  days: Record<number, ParsedDayScript>,
  config: GameConfig
): GameState {
  let state: GameState = {
    ...inputState,
    recentLine: null,
    sceneTitle: null,
    skipNote: null,
    pendingFanTip: null,
  };

  let guard = 0;
  while (guard++ < 300) {
    const day = days[state.dayIndex];
    if (!day) {
      state.screen = 'demo_end';
      return state;
    }

    if (state.ip >= day.nodes.length) {
      if (state.dayIndex < 9) {
        return transitionToNextDay(state, days, config);
      }
      state.screen = 'demo_end';
      return state;
    }

    const node = day.nodes[state.ip];

    switch (node.type) {
      case 'day_meta': {
        state.dayMeta = { ...node.meta };
        state.todayEventSummary = getTodaySummary(state.dayIndex, node.meta.title);
        state.ip++;
        break;
      }

      case 'label': {
        state.currentLabel = node.name;
        if (node.name.startsWith('午后')) state.currentSlot = 'afternoon';
        else if (node.name.startsWith('晨')) state.currentSlot = 'morning';
        else if (node.name.startsWith('夜') || node.name.startsWith('开演前') || node.name.startsWith('首演')) {
          state.currentSlot = 'night';
        }
        // Day 1: trigger 3 male leads' intro cards back-to-back right after they have all appeared (entering 序章_报名)
        if (state.dayIndex === 1 && node.name === '序章_报名') {
          const unseenMen = ['lucien', 'octave', 'guy'].filter((id) => !state.seenIntroCards.includes(id));
          if (unseenMen.length > 0) {
            state.seenIntroCards = [...state.seenIntroCards, ...unseenMen];
            state.pendingIntroCards = [...state.pendingIntroCards, ...unseenMen];
            state.ip++;
            return state;
          }
        }
        state.ip++;
        break;
      }

      case 'skip_note': {
        state.skipNote = interpolateText(node.text, state, config);
        state.ip++;
        return state;
      }

      case 'bg': {
        state.bg = node.id;
        state.ip++;
        break;
      }

      case 'bgm': {
        state.bgm = node.name;
        state.ip++;
        break;
      }

      case 'se': {
        const nextNode = day.nodes[state.ip + 1];
        if (nextNode && nextNode.type === 'dialogue') {
          state.vars = { ...state.vars, _pendingSe: node.text };
          state.ip++;
        } else {
          state.recentLine = {
            speaker: '声响',
            text: `（${node.text}）`,
            isNarration: true,
            isHint: false,
            se: node.text,
          };
          state.ip++;
          return state;
        }
        break;
      }

      case 'scene_title': {
        const cleanTop = node.top.replace(/[，。！？、,.]/g, '');
        const cleanBottom = node.bottom.replace(/[，。！？、,.]/g, '');
        state.currentQuoteCouplet = { top: cleanTop, bottom: cleanBottom };
        state.sceneTitle = { top: node.top, bottom: node.bottom };
        state.ip++;
        return state;
      }

      case 'show': {
        const charId = resolveCharId(node.charId);
        const filtered = state.portraits.filter((p) => p.charId !== charId);
        const entry: PortraitOnStage = {
          charId,
          mood: node.mood as MoodName,
          position: node.position,
          distance: node.distance,
        };
        state.portraits = [...filtered, entry];

        // Aunt Boirose gets her intro card right at Day 1 opening
        if (charId === 'aunt_boirose' && !state.seenIntroCards.includes('aunt_boirose')) {
          state.seenIntroCards = [...state.seenIntroCards, 'aunt_boirose'];
          state.pendingIntroCards = [...state.pendingIntroCards, 'aunt_boirose'];
          state.ip++;
          return state;
        }
        state.ip++;
        break;
      }

      case 'hide': {
        const charId = resolveCharId(node.charId);
        state.portraits = state.portraits.filter((p) => p.charId !== charId);
        state.ip++;
        break;
      }

      case 'hide_all': {
        state.portraits = [];
        state.ip++;
        break;
      }

      case 'night_event': {
        state.flags = { ...state.flags, night_event_today: true };
        state.ip++;
        break;
      }

      case 'cg': {
        state.cg = { id: node.id, hold: node.hold };
        state.ip++;
        break;
      }

      case 'cg_end': {
        state.cg = null;
        state.ip++;
        break;
      }

      case 'dialogue': {
        // Trigger intro card on first line of supporting characters
        const introId = SPEAKER_TO_INTRO_ID[node.speaker];
        if (introId && !state.seenIntroCards.includes(introId)) {
          state.seenIntroCards = [...state.seenIntroCards, introId];
          state.pendingIntroCards = [...state.pendingIntroCards, introId];
          // Keep state.ip on this dialogue node so it shows right after intro card closes!
          return state;
        }

        const text = interpolateText(node.text, state, config);
        if (state.dayIndex === 2 && text.includes('站到第二排去')) {
          state.roleRow = 2;
          state.role = '牧羊女群舞·第二排·台词一句';
        } else if (state.dayIndex === 5 && text.includes('你站第一排')) {
          state.roleRow = 1;
          state.role = '牧羊女群舞·第一排·台词一句';
        }
        const pendingSe = typeof state.vars._pendingSe === 'string' ? state.vars._pendingSe : undefined;
        if (pendingSe) {
          const nextVars = { ...state.vars };
          delete nextVars._pendingSe;
          state.vars = nextVars;
        }
        state.recentLine = {
          speaker: node.speaker,
          text,
          isNarration: node.isNarration,
          isHint: node.isHint,
          se: pendingSe,
          lineKey: node.lineKey,
        };
        if (!node.isHint) {
          state.logHistory = [
            ...state.logHistory.slice(-140),
            { day: state.dayIndex, speaker: node.speaker, text, isNarration: node.isNarration },
          ];
        }
        state.ip++;
        return state;
      }

      case 'choice': {
        const ctxLabel = state.currentLabel || 'start';
        // A quiz (a choice right after [fan_quiz]) never shows 「选过 ✓」: that would give the answer away
        // on a replay (测试记录3 · 三-6). Such options carry no choiceKey, so they are neither marked nor tracked.
        let isQuiz = false;
        for (let back = state.ip - 1; back >= 0; back--) {
          const prev = day.nodes[back];
          if (prev.type === 'fan_quiz') {
            isQuiz = true;
            break;
          }
          if (prev.type === 'choice' || prev.type === 'label') break;
        }
        const visible = node.options
          .filter((opt) => !opt.require || evaluateCondition(opt.require, state))
          .map((opt, idx) => ({
            ...opt,
            choiceKey: isQuiz ? undefined : `${day.fileName}:${ctxLabel}:${opt.originalIndex ?? idx}`,
          }));
        state.pendingChoice = visible;
        // Keep the line that led into the choice in the dialogue box instead of an empty
        // 「舞台旁白」 frame (测试记录2 三-1).
        state.recentLine = inputState.recentLine;
        state.ip++;
        return state;
      }

      case 'jump': {
        const targetIp = day.labels[node.target];
        if (targetIp !== undefined) {
          state.ip = targetIp;
        } else {
          state.ip++;
        }
        break;
      }

      case 'jump_by_highest_special': {
        const lSpec = state.stats.characters.lucien?.special ?? 0;
        const oSpec = state.stats.characters.octave?.special ?? 0;
        const gSpec = state.stats.characters.guy?.special ?? 0;
        let idx = 0;
        if (oSpec > lSpec && oSpec >= gSpec) idx = 1;
        else if (gSpec > lSpec && gSpec > oSpec) idx = 2;
        const targetLabel = node.targets[idx] || node.targets[0];
        const targetIp = day.labels[targetLabel];
        state.ip = targetIp !== undefined ? targetIp : state.ip + 1;
        break;
      }

      case 'if': {
        if (evaluateCondition(node.condition, state)) {
          state.ip++;
        } else {
          let scan = findMatchingBranchEnd(day.nodes, state.ip + 1, true);
          while (scan < day.nodes.length) {
            const branchNode = day.nodes[scan];
            if (branchNode.type === 'endif' || branchNode.type === 'else') {
              state.ip = scan + 1;
              break;
            }
            if (branchNode.type === 'elif') {
              if (evaluateCondition(branchNode.condition, state)) {
                state.ip = scan + 1;
                break;
              }
              scan = findMatchingBranchEnd(day.nodes, scan + 1, true);
            } else {
              scan++;
            }
          }
          if (scan >= day.nodes.length) state.ip = scan;
        }
        break;
      }

      case 'elif':
      case 'else': {
        const endIp = findMatchingBranchEnd(day.nodes, state.ip + 1, false);
        state.ip = endIp + 1;
        break;
      }

      case 'endif': {
        state.ip++;
        break;
      }

      case 'stat': {
        for (const expr of node.expressions) {
          state = applyStatExpression(expr, state, config);
        }
        state.ip++;
        break;
      }

      case 'flag': {
        state.flags = { ...state.flags, [node.name]: true };
        state.ip++;
        break;
      }

      case 'item_get': {
        const existing = state.items.find((it) => it.name === node.name);
        if (existing) {
          state.items = state.items.map((it) =>
            it.name === node.name ? { ...it, count: it.count + node.count } : it
          );
        } else {
          state.items = [...state.items, { name: node.name, count: node.count }];
        }
        state.ip++;
        break;
      }

      case 'register': {
        state.pendingRegister = { hint: node.hint };
        state.ip++;
        return state;
      }

      case 'show_note': {
        state.pendingNote = {
          id: node.id,
          lines: node.lines.map((l) => interpolateText(l, state, config)),
        };
        state.ip++;
        return state;
      }

      case 'playbill': {
        const lines = node.lines.map((l) => interpolateText(l, state, config));
        const next1 = day.nodes[state.ip + 1];
        const next2 = day.nodes[state.ip + 2];
        const leadsToDemoEnd =
          (next1?.type === 'note' && next1.text === '__DEMO_END__') ||
          (next2?.type === 'note' && next2.text === '__DEMO_END__');
        if (leadsToDemoEnd) {
          state.endingPlaybillLines = lines;
          state.ip++;
          break;
        }
        state.pendingPlaybill = { lines };
        state.ip++;
        return state;
      }

      case 'quiz': {
        state.pendingQuiz = {
          name: node.name,
          questions: node.questions,
          currentQ: 0,
          correctCount: 0,
          feedback: null,
        };
        state.ip++;
        return state;
      }

      case 'minigame': {
        state.pendingMinigame = {
          kind: node.kind,
          params: node.params,
          difficulty: state.stats.stamina < config.limits.staminaLowThreshold ? 'normal' : 'easy',
        };
        state.ip++;
        return state;
      }

      case 'minigame_chain': {
        let accidents: Array<{ id: string; description: string }> = [];
        let nextIp = state.ip + 1;
        const maybePool = day.nodes[nextIp];
        if (maybePool && maybePool.type === 'accident_pool') {
          accidents = maybePool.accidents;
          nextIp++;
        }
        state.chainState = {
          id: node.id,
          parts: node.parts,
          currentIndex: 0,
          difficulty: node.difficulty,
          accidentRandom: node.accidentRandom,
          accidentTriggered: false,
          totalClap: 0,
          percentages: [],
          accidents,
        };
        state.chainResumeIp = nextIp;
        state.pendingMinigame = {
          kind: node.parts[0],
          params: { level: node.difficulty === 'easy' ? '1' : '2', chain: node.id },
          difficulty: node.difficulty,
        };
        state.ip = nextIp;
        return state;
      }

      case 'accident_pool': {
        state.ip++;
        break;
      }

      case 'minigame_chain_resume': {
        if (state.chainState && state.chainState.currentIndex < state.chainState.parts.length) {
          const part = state.chainState.parts[state.chainState.currentIndex];
          state.pendingMinigame = {
            kind: part,
            params: { level: state.chainState.difficulty === 'easy' ? '1' : '2', chain: state.chainState.id },
            difficulty: state.chainState.difficulty,
          };
          state.ip++;
          return state;
        }
        state.chainState = null;
        state.ip++;
        break;
      }

      case 'fan_teach':
      case 'fan_learn': {
        if (!state.knownFans.includes(node.gesture)) {
          state.knownFans = [...state.knownFans, node.gesture];
        }
        state.ip++;
        break;
      }

      case 'fan_quiz': {
        state.ip++;
        break;
      }

      case 'fan_show': {
        state.pendingFanTip = { charId: resolveCharId(node.charId), gesture: node.gesture };
        state.ip++;
        break;
      }

      case 'slot':
      case 'map': {
        let scan = state.ip;
        let slotType: 'morning' | 'night' = state.currentSlot === 'morning' ? 'morning' : 'night';
        let openLocs: LocationId[] = ['aunt_apartment', 'backstage', 'theatre', 'gallery'];
        let tutorial = false;
        const mapEvents: Record<string, { mode: 'once' | 'first_visit'; target: string }> = {};
        const introLines: string[] = [];

        while (scan < day.nodes.length) {
          const n = day.nodes[scan];
          if (n.type === 'slot') {
            slotType = n.slot;
            scan++;
          } else if (n.type === 'map') {
            openLocs = n.open;
            tutorial = n.tutorial;
            scan++;
          } else if (n.type === 'event_on_map') {
            const eventKey = `${state.dayIndex}:${n.location}:${n.target}`;
            if (
              !(n.mode === 'once' && state.triggeredOnceEvents.includes(eventKey)) &&
              !(n.mode === 'first_visit' && state.visitedLocationsEver.includes(n.location))
            ) {
              mapEvents[n.location] = { mode: n.mode, target: n.target };
            }
            scan++;
          } else if (n.type === 'dialogue' && (n.isHint || (state.dayIndex === 9 && n.text.includes('首演当天')))) {
            introLines.push(interpolateText(n.text, state, config));
            scan++;
          } else {
            break;
          }
        }

        state.currentSlot = slotType;
        if (slotType === 'night') state.morningDone = true;

        const nextNode = day.nodes[scan];
        if (nextNode && nextNode.type === 'label' && nextNode.name === '夜_选择') {
          state.vars = { ...state.vars, _openLocations: openLocs.join(',') };
          if (introLines.length) {
            state.recentLine = {
              speaker: '提示',
              text: introLines.join(' '),
              isNarration: false,
              isHint: true,
            };
          }
          state.ip = scan;
          if (introLines.length) return state;
          break;
        }

        const resumeIp = findSlotResumeIp(day, scan, mapEvents);
        state.activeSlot = {
          slot: slotType,
          openLocations: openLocs,
          tutorial,
          mapEvents,
          visitedInSlot: [],
          resumeIp,
          presentByLocation: getPresentCharactersForSlot(state.dayIndex, slotType, openLocs),
        };
        // Open Schedule Hub (004) except on Day 1 Tutorial Night which opens Map directly (or Schedule Hub with open map button)
        state.showScheduleHub = !tutorial;
        if (introLines.length) {
          state.recentLine = {
            speaker: '提示',
            text: introLines.join(' '),
            isNarration: false,
            isHint: true,
          };
        }
        state.ip = scan;
        return state;
      }

      case 'map_free': {
        const savedOpen =
          typeof state.vars._openLocations === 'string'
            ? (state.vars._openLocations.split(',').filter(Boolean) as LocationId[])
            : (['aunt_apartment', 'backstage', 'theatre', 'gallery', 'card_room', 'hall_of_mirrors'] as LocationId[]);
        state.activeSlot = {
          slot: 'night',
          openLocations: savedOpen,
          tutorial: false,
          mapEvents: {},
          visitedInSlot: [],
          resumeIp: state.ip + 1,
          presentByLocation: getPresentCharactersForSlot(state.dayIndex, 'night', savedOpen),
        };
        state.showScheduleHub = false;
        state.ip++;
        return state;
      }

      case 'event_on_map': {
        state.ip++;
        break;
      }

      case 'free_talk': {
        const charId = resolveCharId(node.charId);
        let resumeIp = state.ip + 1;
        for (let j = state.ip + 1; j < day.nodes.length; j++) {
          if (day.nodes[j].type === 'after_free_talk') {
            resumeIp = j + 1;
            break;
          }
        }
        // 测试记录6 二-4: the scene's last lines (his greeting) open the talk panel instead of a blank page
        const lead: Array<{ speaker: 'npc'; text: string }> = [];
        for (let j = state.ip - 1; j >= 0 && lead.length < 2; j--) {
          const prev = day.nodes[j];
          if (prev.type === 'dialogue') {
            if (prev.isNarration || prev.isHint) break;
            lead.unshift({ speaker: 'npc', text: interpolateText(prev.text, state, config) });
            continue;
          }
          if (prev.type === 'show' || prev.type === 'se' || prev.type === 'bgm' || prev.type === 'hide') continue;
          break;
        }
        state.freeTalkSession = {
          charId,
          location: node.location,
          turnsLeft: config.limits.freeTalkMaxTurns,
          maxTurns: config.limits.freeTalkMaxTurns,
          drawnTopics: [],
          history: lead,
          sessionDelta: { trust: 0, special: 0, affection: 0 },
          consecutiveFailures: 0,
          latestMood: '平静',
          ended: false,
          resumeIp,
        };
        if (!state.talkedToday.includes(charId)) {
          state.talkedToday = [...state.talkedToday, charId];
        }
        state.ip++;
        return state;
      }

      case 'free_talk_choice': {
        let resumeIp = state.ip + 1;
        for (let j = state.ip + 1; j < day.nodes.length; j++) {
          if (day.nodes[j].type === 'after_free_talk') {
            resumeIp = j + 1;
            break;
          }
        }
        state.freeTalkChoice = {
          options: node.options,
          location: node.location,
          resumeIp,
        };
        state.ip++;
        return state;
      }

      case 'after_free_talk': {
        state.ip++;
        break;
      }

      case 'evidence_open': {
        state.evidenceOpen = true;
        state.ip++;
        break;
      }

      case 'evidence_add': {
        if (!state.evidence.some((e) => e.id === node.id)) {
          state.evidence = [
            ...state.evidence,
            {
              id: node.id,
              title: node.title,
              description: node.description,
              updates: [],
              obtainedDay: state.dayMeta.date,
            },
          ];
        }
        state.ip++;
        break;
      }

      case 'evidence_update': {
        state.evidence = state.evidence.map((e) =>
          e.id === node.id ? { ...e, updates: [...e.updates, node.text] } : e
        );
        state.ip++;
        break;
      }

      case 'evidence_link': {
        state.evidence = state.evidence.map((e) =>
          e.id === node.id1
            ? {
                ...e,
                linkedTo: [...(e.linkedTo || []), { targetId: node.id2, reason: node.reason }],
              }
            : e
        );
        state.ip++;
        break;
      }

      case 'rumor': {
        const backstage = interpolateText(node.backstage, state, config);
        const fan = interpolateText(node.fan, state, config);
        state.rumors = [{ dayDate: state.dayMeta.date, backstage, fan }, ...state.rumors];
        state.pendingRumor = { backstage, fan };
        state.ip++;
        return state;
      }

      case 'letter': {
        const lines = node.lines.map((l) => interpolateText(l, state, config));
        state.letters = [
          ...state.letters,
          { id: node.id, title: '母亲的家书', body: lines.join('\n') },
        ];
        state.pendingLetter = { id: node.id, lines };
        state.ip++;
        return state;
      }

      case 'letter_reply': {
        state.pendingLetterReply = { id: node.id, hint: node.hint };
        state.ip++;
        return state;
      }

      case 'matchmaker_list': {
        const lines = node.lines.map((l) => interpolateText(l, state, config));
        state.matchmakerList = lines;
        state.pendingMatchmaker = { act: node.act, lines };
        state.ip++;
        return state;
      }

      case 'premiere_result': {
        const lines = node.lines.map((l) => interpolateText(l, state, config));
        state.pendingPremiereResult = { lines };
        state.ip++;
        return state;
      }

      case 'unlock': {
        const cid = resolveCharId(node.charId);
        const cur = state.unlockedLayers[cid] || [];
        if (!cur.includes(node.layer)) {
          state.unlockedLayers = { ...state.unlockedLayers, [cid]: [...cur, node.layer] };
        }
        state.ip++;
        break;
      }

      case 'note': {
        if (node.text === '__DAY_END__') {
          if (state.dayIndex < 9) {
            return transitionToNextDay(state, days, config);
          }
          const actEndIp = day.labels['第一幕终'];
          if (actEndIp !== undefined && state.ip < actEndIp) {
            state.ip = actEndIp;
            break;
          }
          state.screen = 'demo_end';
          return state;
        }
        if (node.text === '__DEMO_END__') {
          state.screen = 'demo_end';
          return state;
        }
        state.ip++;
        break;
      }
    }
  }

  return state;
}

export function transitionToNextDay(
  prevState: GameState,
  days: Record<number, ParsedDayScript>,
  config: GameConfig
): GameState {
  const nextIndex = prevState.dayIndex + 1;
  const nextDay = days[nextIndex];
  if (!nextDay) {
    return { ...prevState, screen: 'demo_end' };
  }

  let clap = prevState.stats.clap;
  let outfitNote: string | undefined;
  const currentOutfit = prevState.wardrobe.find((w) => w.id === prevState.currentOutfitId);
  if (currentOutfit && currentOutfit.usedCountAct1 >= config.limits.wardrobeRepeatLimit) {
    clap = Math.max(config.limits.statMin, clap + config.limits.wardrobeRepeatClapPenalty);
    outfitNote = `你连续三次在夜里穿了同一套「${currentOutfit.name}」，清晨走廊里隐约飘来几句「不体面」的议论。（掌声 ${config.limits.wardrobeRepeatClapPenalty}）`;
  }

  let stamina = prevState.stats.stamina;
  let talent = prevState.stats.talent;
  if (stamina <= 0) {
    stamina = 40;
    outfitNote = (outfitNote ? outfitNote + '\n' : '') + '昨夜你累到近乎病倒，勉强撑着起来赶排练。';
    if (prevState.profile.talent === '金嗓子') {
      talent = Math.max(0, talent - 1);
      outfitNote += '（嗓音略哑，才艺 -1）';
    }
  }

  // 测试记录5 任务11-4: a fixed night event ends the day without 「回房睡觉」, but she still sleeps a little
  let statToast: string | undefined;
  const flags = { ...prevState.flags };
  if (flags.night_event_today) {
    delete flags.night_event_today;
    const gain = Math.max(0, Math.min(config.limits.statMax, stamina + (config.limits.nightEventStaminaGain ?? 10)) - stamina);
    if (gain > 0) {
      stamina += gain;
      statToast = `夜里总算合了会儿眼：体力 +${gain}`;
    }
  }

  const nextState: GameState = {
    ...prevState,
    flags,
    pendingStatToast: statToast,
    dayIndex: nextIndex,
    ip: 0,
    dayMeta: { ...nextDay.meta },
    currentSlot: 'morning',
    morningDone: false,
    todayEventSummary: getTodaySummary(nextIndex, nextDay.meta.title),
    talkedToday: [],
    portraits: [],
    cg: null,
    activeSlot: null,
    showScheduleHub: false,
    lastOutfitPenaltyNote: outfitNote,
    stats: {
      ...prevState.stats,
      clap,
      talent,
      stamina,
    },
  };

  return advanceScript(nextState, days, config);
}
