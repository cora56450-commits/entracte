import { GameConfig, GameState } from '../types/game';

const CHAR_ALIAS: Record<string, string> = {
  aunt: 'aunt_boirose',
  lucien: 'lucien',
  octave: 'octave',
  guy: 'guy',
  hortense: 'hortense',
  baptiste: 'baptiste',
  ninon: 'ninon',
  pompadour: 'pompadour',
  marcelin: 'marcelin',
};

const GRADE_RANK: Record<string, number> = {
  S: 4,
  A: 3,
  B: 2,
  C: 1,
  妙: 3,
  可: 2,
  砸: 1,
};

export function resolveCharId(raw: string): string {
  return CHAR_ALIAS[raw] ?? raw;
}

export function resolveValue(token: string, state: GameState, config?: GameConfig): string | number | boolean {
  const t = token.trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    return t.slice(1, -1);
  }
  if (t === 'true') return true;
  if (t === 'false') return false;
  if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);

  switch (t) {
    case '出身':
      return state.profile.origin;
    case '天赋':
      return state.profile.talent;
    case '随身之物':
      return '一个小本子';
    case '芳名':
      return state.profile.firstName;
    case '家族':
    case '家族名':
      return state.profile.familyName;
    case '年龄':
      return state.profile.age;
    case '性别':
      return state.profile.gender;
    case 'clap':
    case '掌声':
      return state.stats.clap;
    case 'talent':
    case '天赋值':
      return state.stats.talent;
    case 'stamina':
    case '精神':
      return state.stats.stamina;
    case 'money':
    case '零用钱':
      return state.stats.money;
    case 'role':
    case '本幕角色':
      return state.role;
    case 'role_row':
      return state.roleRow;
    // 测试记录6 12-6 (Cora): Lucien keeps his old nickname, but corrects himself once she has moved up
    case 'lucien_addr':
      return state.roleRow === 1
        ? '第三排左数第二位——不对，如今是第一排了，我这张嘴还留在第三排'
        : state.roleRow === 2
        ? '第三排左数第二位——哦，第二排了，恕我眼拙'
        : '第三排左数第二位';
    case 'minigame.grade':
      return state.lastMinigame.grade;
    case 'minigame.clap':
      return state.lastMinigame.clap;
    case 'minigame.misses':
      return state.lastMinigame.misses ?? 0;
    case 'minigame.misses_zh': {
      const n = state.lastMinigame.misses ?? 0;
      const zh = ['零', '一', '两', '三', '四', '五', '六', '七', '八', '九', '十'];
      return n <= 10 ? zh[n] : String(n);
    }
    case 'minigame.win':
      return Boolean(state.lastMinigame.win);
    case 'quiz.correct':
      return state.lastQuizCorrect;
    case 'chain.clap':
      return state.lastChainClap;
    case 'accident':
      return state.vars.accident ?? '';
    case 'clap_delta': {
      const base = config?.initialStats.clap ?? 10;
      const diff = state.stats.clap - base;
      return diff >= 0 ? `+${diff}` : `${diff}`;
    }
    case 'pompadour_comment': {
      if (state.flags.premiere_saved) {
        return '「那位临危不乱的牧羊女，倒像是排过十遍一样。」';
      }
      if (state.stats.clap >= 35 || state.flags.pompadour_noticed) {
        return '「整齐，很有精神。下一季可以往前站一站。」';
      }
      return '「还算稳妥，先留着看看。」';
    }
    case 'king_reaction': {
      if (state.flags.premiere_saved || state.stats.clap >= 40) {
        // 测试记录5 二-4: the laugh follows tonight's accident (the cat was day 6's rehearsal)
        const moment =
          state.vars.accident === '假发着火'
            ? '骑士的假发冒烟时'
            : state.vars.accident === '公爵超时'
              ? '公爵大人念到第十拍新词时'
              : state.vars.accident === '仙女忘词'
                ? '伯爵夫人把扇柄递出来时'
                : '第二场时';
        return `前排包厢里的金扇子停了下来；陛下在${moment}笑了一次，谢幕时又笑了一次。`;
      }
      return '国王包厢里的金扇子微微一摇，给了几下不轻不重的掌声。';
    }
    case 'next_role_tier': {
      const tiers = config?.clapTiers ?? [];
      const found = tiers.find((tier) => state.stats.clap >= tier.min && state.stats.clap <= tier.max);
      return found ? `${found.label}（${found.desc}）` : '群舞';
    }
  }

  if (t.includes('.')) {
    const [rawChar, prop] = t.split('.');
    const charId = resolveCharId(rawChar);
    const rel = state.stats.characters[charId];
    if (rel && (prop === 'affection' || prop === 'trust' || prop === 'special')) {
      return rel[prop] ?? 0;
    }
    if (prop === 'flag') {
      return state.flags[`${charId}.flag`] ?? '';
    }
  }

  if (t in state.vars) return state.vars[t];
  if (t in state.flags) return state.flags[t];

  return t;
}

function evalAtom(atom: string, state: GameState): boolean {
  const expr = atom.trim();
  if (!expr) return true;

  if (expr.startsWith('fan_known=')) {
    const gesture = expr.slice('fan_known='.length).trim();
    return state.knownFans.includes(gesture as never);
  }

  const opMatch = expr.match(/^(.+?)(>=|<=|==|!=|>|<)(.+)$/);
  if (opMatch) {
    const leftRaw = opMatch[1].trim();
    const op = opMatch[2];
    const rightRaw = opMatch[3].trim();

    const lv = resolveValue(leftRaw, state);
    const rv = resolveValue(rightRaw, state);

    if (leftRaw === 'minigame.grade' && typeof lv === 'string' && typeof rv === 'string' && op !== '==' && op !== '!=') {
      const lr = GRADE_RANK[lv] ?? 0;
      const rr = GRADE_RANK[rv] ?? 0;
      if (op === '>=') return lr >= rr;
      if (op === '<=') return lr <= rr;
      if (op === '>') return lr > rr;
      if (op === '<') return lr < rr;
    }

    // improv grades (妙/可/砸) against letter grades in old scripts (grade==B): compare by rank
    if (leftRaw === 'minigame.grade' && typeof lv === 'string' && typeof rv === 'string' && (op === '==' || op === '!=')) {
      const improv = ['妙', '可', '砸'];
      if (improv.includes(lv) !== improv.includes(rv) && GRADE_RANK[lv] && GRADE_RANK[rv]) {
        const same = GRADE_RANK[lv] === GRADE_RANK[rv];
        return op === '==' ? same : !same;
      }
    }

    if (op === '==') return String(lv) === String(rv);
    if (op === '!=') return String(lv) !== String(rv);

    const ln = Number(lv);
    const rn = Number(rv);
    if (!Number.isNaN(ln) && !Number.isNaN(rn)) {
      if (op === '>=') return ln >= rn;
      if (op === '<=') return ln <= rn;
      if (op === '>') return ln > rn;
      if (op === '<') return ln < rn;
    }
    return false;
  }

  const val = resolveValue(expr, state);
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val > 0;
  return Boolean(state.flags[expr]);
}

export function evaluateCondition(condition: string, state: GameState): boolean {
  const orParts = condition.split(/\s+or\s+/i);
  return orParts.some((orPart) => {
    const andParts = orPart.split(/\s+and\s+/i);
    return andParts.every((atom) => evalAtom(atom, state));
  });
}

export function interpolateText(text: string, state: GameState, config?: GameConfig): string {
  return text.replace(/\{([^}]+)\}/g, (_, key: string) => {
    const val = resolveValue(key.trim(), state, config);
    return String(val ?? '');
  });
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function applyStatExpression(rawExpr: string, state: GameState, config: GameConfig): GameState {
  const expr = interpolateText(rawExpr.trim(), state, config);
  if (!expr) return state;

  const next: GameState = {
    ...state,
    stats: {
      ...state.stats,
      talentCosts: [...state.stats.talentCosts],
      characters: { ...state.stats.characters },
    },
    flags: { ...state.flags },
    vars: { ...state.vars },
  };

  if (expr.startsWith('talent_cost ')) {
    const parts = expr.split(/\s+/);
    const attr = parts[1] || '天赋';
    const delta = Number(parts[2] || -1);
    const notePart = parts.find((p) => p.startsWith('note='));
    const note = notePart ? notePart.slice(5) : '';
    next.stats.talentCosts.push({ attr, delta, note });
    next.stats.talent = clamp(next.stats.talent + delta, config.limits.statMin, config.limits.statMax);
    return next;
  }

  const eqMatch = expr.match(/^([a-zA-Z0-9_.\u4e00-\u9fa5]+)=(.+)$/);
  if (eqMatch) {
    const key = eqMatch[1].trim();
    const val = eqMatch[2].trim();
    if (key === 'role') {
      next.role = val;
      if (val.includes('第二排')) next.roleRow = 2;
      else if (val.includes('第一排')) next.roleRow = 1;
      else if (val.includes('第三排')) next.roleRow = 3;
    } else if (key === 'flag') {
      next.flags[val] = true;
    } else if (key.includes('.')) {
      const [rc, prop] = key.split('.');
      const cid = resolveCharId(rc);
      if (prop === 'flag') {
        next.flags[`${cid}.flag`] = val;
      } else {
        const cur = next.stats.characters[cid] ?? {};
        next.stats.characters[cid] = {
          ...cur,
          [prop]: clamp(Number(val), config.limits.statMin, config.limits.statMax),
        };
      }
    } else {
      next.vars[key] = val;
    }
    return next;
  }

  const deltaMatch = expr.match(/^([a-zA-Z0-9_.\u4e00-\u9fa5]+)\s*([+-])\s*(\d+)$/);
  if (deltaMatch) {
    const key = deltaMatch[1].trim();
    const sign = deltaMatch[2] === '-' ? -1 : 1;
    const amount = Number(deltaMatch[3]) * sign;

    if (key === 'clap' || key === '掌声') {
      next.stats.clap = clamp(next.stats.clap + amount, config.limits.statMin, config.limits.statMax);
    } else if (key === 'talent' || key === '天赋值') {
      next.stats.talent = clamp(next.stats.talent + amount, config.limits.statMin, config.limits.statMax);
    } else if (key === 'stamina' || key === '精神') {
      const before = next.stats.stamina;
      next.stats.stamina = clamp(next.stats.stamina + amount, config.limits.statMin, config.limits.statMax);
      const d = next.stats.stamina - before;
      // 测试记录5 三-9: script stamina changes get a toast like the schedule ones do
      if (d !== 0) next.pendingStatToast = `体力 ${d > 0 ? '+' : ''}${d}`;
    } else if (key === 'money' || key === '零用钱') {
      next.stats.money = Math.max(0, next.stats.money + amount);
    } else if (key.includes('.')) {
      const [rc, prop] = key.split('.');
      const cid = resolveCharId(rc);
      const cur = next.stats.characters[cid] ?? {};
      const isLI = cid === 'lucien' || cid === 'octave' || cid === 'guy';
      // Love interests do not use affection; redirect any legacy affection tweak to special
      const actualProp = isLI && prop === 'affection' ? 'special' : prop;
      if (actualProp === 'affection' || actualProp === 'trust' || actualProp === 'special') {
        next.stats.characters[cid] = {
          ...cur,
          [actualProp]: clamp((cur[actualProp] ?? 0) + amount, config.limits.statMin, config.limits.statMax),
        };
      }
    }
    return next;
  }

  return next;
}
