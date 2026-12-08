import {
  AccidentEntry,
  ChoiceOption,
  DayMeta,
  FallbackMiniChoice,
  FanGestureName,
  ImprovFallbackEntry,
  LocationId,
  ParsedDayScript,
  ParsedFallbackData,
  QuizQuestion,
  ScriptNode,
} from '../types/game';

function parseAttrs(raw: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  // Support key=value where value has no spaces (e.g. weather=阴·有风·冷 or options=a,b,c)
  const tokens = raw.trim().split(/\s+/);
  for (const tok of tokens) {
    const eq = tok.indexOf('=');
    if (eq > 0) {
      const k = tok.slice(0, eq);
      const v = tok.slice(eq + 1);
      attrs[k] = v;
    }
  }
  return attrs;
}

function parseChoiceOption(line: string): ChoiceOption {
  // Format: * 选项文字 -> 目标标签 [require 条件]? {effects}?
  let rest = line.replace(/^\*\s*/, '').trim();

  let effects: string[] | undefined;
  const effMatch = rest.match(/\{([^}]+)\}\s*$/);
  if (effMatch) {
    effects = effMatch[1]
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    rest = rest.slice(0, effMatch.index).trim();
  }

  let require: string | undefined;
  const reqMatch = rest.match(/\[require\s+([^\]]+)\]\s*$/);
  if (reqMatch) {
    require = reqMatch[1].trim();
    rest = rest.slice(0, reqMatch.index).trim();
  }

  const arrowIdx = rest.lastIndexOf('->');
  if (arrowIdx === -1) {
    return { text: rest, target: '', require, effects };
  }
  const text = rest.slice(0, arrowIdx).trim();
  const target = rest.slice(arrowIdx + 2).trim();
  return { text, target, require, effects };
}

function parseDialogueLine(line: string): {
  speaker: string;
  text: string;
  isNarration: boolean;
  isHint: boolean;
} {
  if (line.startsWith('【提示】')) {
    return {
      speaker: '提示',
      text: line.slice('【提示】'.length).trim(),
      isNarration: false,
      isHint: true,
    };
  }
  if (line.startsWith('旁白：')) {
    return {
      speaker: '旁白',
      text: line.slice('旁白：'.length).trim(),
      isNarration: true,
      isHint: false,
    };
  }
  const colonIdx = line.indexOf('：');
  if (colonIdx > 0 && colonIdx <= 14) {
    const speaker = line.slice(0, colonIdx).trim();
    let text = line.slice(colonIdx + 1).trim();
    if (text.startsWith('「') && text.endsWith('」')) {
      text = text.slice(1, -1);
    }
    return {
      speaker,
      text,
      isNarration: false,
      isHint: false,
    };
  }
  return {
    speaker: '旁白',
    text: line,
    isNarration: true,
    isHint: false,
  };
}

export function parseDayScript(rawText: string, dayIndex: number, fileName: string): ParsedDayScript {
  const lines = rawText.replace(/\r\n/g, '\n').split('\n');
  const nodes: ScriptNode[] = [];
  const labels: Record<string, number> = {};

  let meta: DayMeta = {
    act: 1,
    date: `1749-11-${23 + dayIndex}`,
    weekday: '一',
    countdown: 18 - dayIndex * 2,
    weather: '阴·冷',
    title: fileName,
  };

  let i = 0;
  while (i < lines.length) {
    const rawLine = lines[i].trim();
    i++;
    if (!rawLine) continue;

    if (rawLine.startsWith('# ')) {
      meta.title = rawLine.slice(2).trim();
      continue;
    }

    if (rawLine.startsWith('## ')) {
      const name = rawLine.slice(3).trim();
      labels[name] = nodes.length;
      nodes.push({ type: 'label', name });
      continue;
    }

    // Directives starting with [
    if (rawLine.startsWith('[') && rawLine.endsWith(']')) {
      const inner = rawLine.slice(1, -1).trim();

      // Multi-line block directives
      if (inner === 'choice') {
        const options: ChoiceOption[] = [];
        while (i < lines.length) {
          const sub = lines[i].trim();
          i++;
          if (sub === '[/choice]') break;
          if (sub.startsWith('*')) {
            options.push({ ...parseChoiceOption(sub), originalIndex: options.length });
          }
        }
        nodes.push({ type: 'choice', options });
        continue;
      }

      if (inner === 'register') {
        const hintLines: string[] = [];
        while (i < lines.length) {
          const sub = lines[i].trim();
          i++;
          if (sub === '[/register]') break;
          if (sub) hintLines.push(sub.replace(/^【提示】/, '').trim());
        }
        nodes.push({ type: 'register', hint: hintLines.join('\n') });
        continue;
      }

      if (inner.startsWith('show_note ')) {
        const id = inner.slice('show_note '.length).trim();
        const blockLines: string[] = [];
        while (i < lines.length) {
          const sub = lines[i].trim();
          i++;
          if (sub === '[/show_note]') break;
          if (sub) blockLines.push(sub);
        }
        nodes.push({ type: 'show_note', id, lines: blockLines });
        continue;
      }

      if (inner === 'playbill') {
        const blockLines: string[] = [];
        while (i < lines.length) {
          const sub = lines[i].trim();
          i++;
          if (sub === '[/playbill]') break;
          if (sub) blockLines.push(sub);
        }
        nodes.push({ type: 'playbill', lines: blockLines });
        continue;
      }

      if (inner === 'accident_pool') {
        const accidents: AccidentEntry[] = [];
        while (i < lines.length) {
          const sub = lines[i].trim();
          i++;
          if (sub === '[/accident_pool]') break;
          if (sub.startsWith('-')) {
            const clean = sub.slice(1).trim();
            const sep = clean.indexOf('：');
            if (sep > 0) {
              accidents.push({
                id: clean.slice(0, sep).trim(),
                description: clean.slice(sep + 1).trim(),
              });
            }
          }
        }
        nodes.push({ type: 'accident_pool', accidents });
        continue;
      }

      if (inner.startsWith('quiz ')) {
        const name = inner.slice('quiz '.length).trim();
        const questions: QuizQuestion[] = [];
        let curQ: QuizQuestion | null = null;
        while (i < lines.length) {
          const sub = lines[i].trim();
          i++;
          if (sub === '[/quiz]') break;
          if (!sub) continue;
          if (sub.startsWith('?')) {
            curQ = { prompt: sub.slice(1).trim(), options: [] };
            questions.push(curQ);
          } else if (sub.startsWith('*') && curQ) {
            const body = sub.slice(1).trim();
            const arrow = body.lastIndexOf('->');
            const text = arrow > -1 ? body.slice(0, arrow).trim() : body;
            const res = arrow > -1 ? body.slice(arrow + 2).trim() : 'correct';
            if (res === 'correct' || res.startsWith('correct ')) {
              // `-> correct 吕西安：「…」` gives this question its own praise (测试记录6 三-4)
              const praise = res.slice('correct'.length).trim();
              curQ.options.push(praise ? { text, isCorrect: true, rightFeedback: praise } : { text, isCorrect: true });
            } else {
              const fb = res.startsWith('wrong') ? res.slice(5).trim() : res;
              curQ.options.push({ text, isCorrect: false, wrongFeedback: fb });
            }
          }
        }
        nodes.push({ type: 'quiz', name, questions });
        continue;
      }

      if (inner === 'rumor') {
        let backstage = '';
        let fan = '';
        while (i < lines.length) {
          const sub = lines[i].trim();
          i++;
          if (sub === '[/rumor]') break;
          if (sub.startsWith('后台：')) backstage = sub.slice(3).trim();
          else if (sub.startsWith('扇底：')) fan = sub.slice(3).trim();
        }
        nodes.push({ type: 'rumor', backstage, fan });
        continue;
      }

      if (inner.startsWith('letter ')) {
        const id = inner.slice('letter '.length).trim();
        const blockLines: string[] = [];
        while (i < lines.length) {
          const sub = lines[i].trim();
          i++;
          if (sub === '[/letter]') break;
          if (sub) blockLines.push(sub);
        }
        nodes.push({ type: 'letter', id, lines: blockLines });
        continue;
      }

      if (inner.startsWith('letter_reply ')) {
        const id = inner.slice('letter_reply '.length).trim();
        const hintLines: string[] = [];
        while (i < lines.length) {
          const sub = lines[i].trim();
          i++;
          if (sub === '[/letter_reply]') break;
          if (sub) hintLines.push(sub.replace(/^【提示】/, '').trim());
        }
        nodes.push({ type: 'letter_reply', id, hint: hintLines.join('\n') });
        continue;
      }

      if (inner.startsWith('matchmaker_list')) {
        const attrs = parseAttrs(inner.slice('matchmaker_list'.length));
        const blockLines: string[] = [];
        while (i < lines.length) {
          const sub = lines[i].trim();
          i++;
          if (sub === '[/matchmaker_list]') break;
          if (sub) blockLines.push(sub);
        }
        nodes.push({ type: 'matchmaker_list', act: Number(attrs.act || 1), lines: blockLines });
        continue;
      }

      if (inner === 'premiere_result') {
        const blockLines: string[] = [];
        while (i < lines.length) {
          const sub = lines[i].trim();
          i++;
          if (sub === '[/premiere_result]') break;
          if (sub) blockLines.push(sub);
        }
        nodes.push({ type: 'premiere_result', lines: blockLines });
        continue;
      }

      // Single-line bracket directives
      const sp = inner.search(/\s/);
      const cmd = sp === -1 ? inner : inner.slice(0, sp);
      const argStr = sp === -1 ? '' : inner.slice(sp + 1).trim();

      switch (cmd) {
        case 'day': {
          const attrs = parseAttrs(argStr);
          meta = {
            ...meta,
            act: Number(attrs.act || 1),
            date: attrs.date || meta.date,
            weekday: attrs.weekday || meta.weekday,
            countdown: Number(attrs.countdown ?? meta.countdown),
            weather: attrs.weather || meta.weather,
          };
          nodes.push({ type: 'day_meta', meta: { ...meta } });
          break;
        }
        case 'skip_note':
          nodes.push({ type: 'skip_note', text: argStr });
          break;
        case 'bg':
          nodes.push({ type: 'bg', id: argStr });
          break;
        case 'fade_in': {
          const parts = argStr.split(/\s+/);
          nodes.push({ type: 'bg', id: parts[0], fadeSeconds: Number(parts[1] || 1.5) });
          break;
        }
        case 'bgm':
          nodes.push({ type: 'bgm', name: argStr });
          break;
        case 'se':
          nodes.push({ type: 'se', text: argStr });
          break;
        case 'scene_title': {
          const comma = argStr.indexOf('，');
          if (comma > -1) {
            nodes.push({
              type: 'scene_title',
              top: argStr.slice(0, comma + 1).trim(),
              bottom: argStr.slice(comma + 1).trim(),
            });
          } else {
            nodes.push({ type: 'scene_title', top: argStr, bottom: '' });
          }
          break;
        }
        case 'show': {
          const parts = argStr.split(/\s+/);
          const charId = parts[0];
          const mood = parts[1] || '平静';
          const position = (parts[2] as 'left' | 'center' | 'right') || 'center';
          const distance = parts.includes('distance=far') ? 'far' : undefined;
          nodes.push({ type: 'show', charId, mood, position, distance });
          break;
        }
        case 'hide':
          nodes.push({ type: 'hide', charId: argStr });
          break;
        case 'night_event':
          nodes.push({ type: 'night_event' });
          break;
        case 'hide_all':
          nodes.push({ type: 'hide_all' });
          break;
        case 'cg': {
          const parts = argStr.split(/\s+/);
          nodes.push({ type: 'cg', id: parts[0], hold: parts.includes('hold') });
          break;
        }
        case 'cg_end':
          nodes.push({ type: 'cg_end' });
          break;
        case 'jump':
          nodes.push({ type: 'jump', target: argStr });
          break;
        case 'jump_by_highest_special':
        case 'jump_by_highest_affection': {
          const parts = argStr.split(/\s+/);
          nodes.push({
            type: 'jump_by_highest_special',
            targets: [parts[0] || '', parts[1] || '', parts[2] || ''],
          });
          break;
        }
        case 'if':
          nodes.push({ type: 'if', condition: argStr });
          break;
        case 'elif':
          nodes.push({ type: 'elif', condition: argStr });
          break;
        case 'else':
          nodes.push({ type: 'else' });
          break;
        case 'endif':
          nodes.push({ type: 'endif' });
          break;
        case 'stat': {
          const exprs = argStr.split(',').map((s) => s.trim()).filter(Boolean);
          nodes.push({ type: 'stat', expressions: exprs, raw: argStr });
          break;
        }
        case 'flag':
          nodes.push({ type: 'flag', name: argStr });
          break;
        case 'item': {
          // [item get 名称 数量?]
          const parts = argStr.split(/\s+/);
          const name = parts[1] || parts[0];
          const count = Number(parts[2] || 1);
          nodes.push({ type: 'item_get', name, count });
          break;
        }
        case 'slot':
          nodes.push({ type: 'slot', slot: (argStr === 'morning' ? 'morning' : 'night') });
          break;
        case 'map': {
          const attrs = parseAttrs(argStr);
          const open = (attrs.open || '')
            .split(',')
            .map((s) => s.trim() as LocationId)
            .filter(Boolean);
          nodes.push({ type: 'map', open, tutorial: attrs.tutorial === '1' });
          break;
        }
        case 'map_free':
          nodes.push({ type: 'map_free' });
          break;
        case 'event_on_map': {
          const parts = argStr.split(/\s+/);
          const location = parts[0] as LocationId;
          const attrs = parseAttrs(parts.slice(1).join(' '));
          if (attrs.first_visit) {
            nodes.push({ type: 'event_on_map', location, mode: 'first_visit', target: attrs.first_visit });
          } else if (attrs.once) {
            nodes.push({ type: 'event_on_map', location, mode: 'once', target: attrs.once });
          }
          break;
        }
        case 'minigame': {
          const parts = argStr.split(/\s+/);
          const kind = parts[0] as 'sing' | 'dance' | 'lines' | 'improv' | 'cavagnole';
          const params = parseAttrs(parts.slice(1).join(' '));
          nodes.push({ type: 'minigame', kind, params });
          break;
        }
        case 'minigame_chain': {
          const parts = argStr.split(/\s+/);
          const id = parts[0];
          const attrs = parseAttrs(parts.slice(1).join(' '));
          const gameParts = (attrs.parts || 'dance,lines,sing')
            .split(',')
            .map((s) => s.trim() as 'sing' | 'dance' | 'lines');
          nodes.push({
            type: 'minigame_chain',
            id,
            parts: gameParts,
            difficulty: attrs.difficulty === 'easy' ? 'easy' : 'normal',
            accidentRandom: attrs.accident === 'random',
          });
          break;
        }
        case 'minigame_chain_resume':
          nodes.push({ type: 'minigame_chain_resume' });
          break;
        case 'fan_teach':
          nodes.push({ type: 'fan_teach', gesture: argStr as FanGestureName });
          break;
        case 'fan_learn':
          nodes.push({ type: 'fan_learn', gesture: argStr as FanGestureName });
          break;
        case 'fan_quiz':
          nodes.push({ type: 'fan_quiz' });
          break;
        case 'fan_show': {
          const parts = argStr.split(/\s+/);
          nodes.push({ type: 'fan_show', charId: parts[0], gesture: parts.slice(1).join(' ') as FanGestureName });
          break;
        }
        case 'free_talk': {
          const parts = argStr.split(/\s+/);
          const charId = parts[0];
          const attrs = parseAttrs(parts.slice(1).join(' '));
          nodes.push({
            type: 'free_talk',
            charId,
            location: (attrs.location || 'backstage') as LocationId,
            openerDone: attrs.opener_done === '1',
          });
          break;
        }
        case 'free_talk_choice': {
          const attrs = parseAttrs(argStr);
          const options = (attrs.options || '').split(',').map((s) => s.trim()).filter(Boolean);
          nodes.push({
            type: 'free_talk_choice',
            options,
            location: (attrs.location || 'supper_room') as LocationId,
          });
          break;
        }
        case 'after_free_talk':
          nodes.push({ type: 'after_free_talk' });
          break;
        case 'evidence_open':
          nodes.push({ type: 'evidence_open' });
          break;
        case 'evidence': {
          // add id title desc | update id text | link id1 id2 reason
          const parts = argStr.split(/\s+/);
          const subCmd = parts[0];
          if (subCmd === 'add') {
            const id = parts[1];
            const title = parts[2];
            const description = parts.slice(3).join(' ');
            nodes.push({ type: 'evidence_add', id, title, description });
          } else if (subCmd === 'update') {
            const id = parts[1];
            const text = parts.slice(2).join(' ');
            nodes.push({ type: 'evidence_update', id, text });
          } else if (subCmd === 'link') {
            const id1 = parts[1];
            const id2 = parts[2];
            const reason = parts.slice(3).join(' ');
            nodes.push({ type: 'evidence_link', id1, id2, reason });
          }
          break;
        }
        case 'unlock': {
          const parts = argStr.split(/\s+/);
          nodes.push({ type: 'unlock', charId: parts[0], layer: parts[1] });
          break;
        }
        case 'note':
        case 'free_note':
          nodes.push({ type: 'note', text: argStr });
          break;
        case 'day_end':
          nodes.push({ type: 'note', text: '__DAY_END__' });
          break;
        case 'demo_end':
          nodes.push({ type: 'note', text: '__DEMO_END__' });
          break;
        default:
          nodes.push({ type: 'note', text: `UNKNOWN:${inner}` });
          break;
      }
      continue;
    }

    // Regular dialogue / narration / hint
    const d = parseDialogueLine(rawLine);
    nodes.push({
      type: 'dialogue',
      speaker: d.speaker,
      text: d.text,
      isNarration: d.isNarration,
      isHint: d.isHint,
      lineKey: `${fileName}:${i}`,
    });
  }

  return { dayIndex, fileName, meta, nodes, labels };
}

function groupBeats(rawLines: string[]): Array<Array<{ speaker: string; text: string; isNarration: boolean }>> {
  const beats: Array<Array<{ speaker: string; text: string; isNarration: boolean }>> = [];
  let i = 0;
  while (i < rawLines.length) {
    const cur = parseDialogueLine(rawLines[i]);
    const beat: Array<{ speaker: string; text: string; isNarration: boolean }> = [
      { speaker: cur.speaker, text: cur.text, isNarration: cur.isNarration },
    ];
    // Pair narration + immediate speech, or very short greeting (like 「小姐。」) + immediate follow-up
    if (
      (cur.isNarration || cur.text.length <= 5) &&
      i + 1 < rawLines.length
    ) {
      const next = parseDialogueLine(rawLines[i + 1]);
      beat.push({ speaker: next.speaker, text: next.text, isNarration: next.isNarration });
      i += 2;
      // If Guy's multi-line greeting ("小姐。" -> "八点以后..." -> "……您可以待一刻钟。")
      if (cur.text === '小姐。' && i < rawLines.length && rawLines[i].startsWith('居伊：「……')) {
        const third = parseDialogueLine(rawLines[i]);
        beat.push({ speaker: third.speaker, text: third.text, isNarration: third.isNarration });
        i += 1;
      }
    } else {
      i += 1;
    }
    beats.push(beat);
  }
  return beats;
}

export function parseFallbackScript(rawText: string): ParsedFallbackData {
  const lines = rawText.replace(/\r\n/g, '\n').split('\n');
  const data: ParsedFallbackData = {
    openers: {},
    replies: {},
    leaves: {},
    minis: {},
    improvFallbacks: {},
    letterFallbacks: { 报喜: '', 报忧: '', 撒谎: '' },
    rumorPool: [],
    apiErrorLines: [],
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trim();
    i++;
    if (!line || line.startsWith('#')) continue;

    if (!line.startsWith('[')) continue;
    const inner = line.slice(1, -1).trim();
    const parts = inner.split(/\s+/);
    const cmd = parts[0];

    const readUntilDirective = (): string[] => {
      const buf: string[] = [];
      while (i < lines.length) {
        const nxt = lines[i].trim();
        if (!nxt || nxt.startsWith('#')) {
          i++;
          continue;
        }
        if (nxt.startsWith('[')) break;
        buf.push(nxt);
        i++;
      }
      return buf;
    };

    if (cmd === 'opener') {
      const charId = parts[1];
      const group = parts[2];
      const raw = readUntilDirective();
      data.openers[charId] ??= {};
      data.openers[charId][group] = groupBeats(raw);
    } else if (cmd === 'reply') {
      const charId = parts[1];
      const mood = parts[2];
      const raw = readUntilDirective();
      data.replies[charId] ??= {};
      data.replies[charId][mood] = groupBeats(raw);
    } else if (cmd === 'leave') {
      const charId = parts[1];
      const raw = readUntilDirective();
      data.leaves[charId] = raw.map((l) => parseDialogueLine(l).text);
    } else if (cmd === 'mini') {
      const charId = parts[1];
      const openerLines: Array<{ speaker: string; text: string; isNarration: boolean }> = [];
      const options: FallbackMiniChoice['options'] = [];
      const branches: FallbackMiniChoice['branches'] = {};

      while (i < lines.length) {
        const sub = lines[i].trim();
        if (!sub || sub.startsWith('# ')) {
          i++;
          continue;
        }
        if (sub.startsWith('[choice]')) {
          i++;
          while (i < lines.length) {
            const optLine = lines[i].trim();
            i++;
            if (optLine === '[/choice]') break;
            if (optLine.startsWith('*')) {
              options.push(parseChoiceOption(optLine));
            }
          }
          break;
        }
        const d = parseDialogueLine(sub);
        openerLines.push({ speaker: d.speaker, text: d.text, isNarration: d.isNarration });
        i++;
      }

      // Parse branches ## mini_xxx ... [end_talk]
      while (i < lines.length) {
        const sub = lines[i].trim();
        if (!sub || sub.startsWith('# ')) {
          i++;
          continue;
        }
        if (sub.startsWith('## ')) {
          const branchName = sub.slice(3).trim();
          i++;
          const branchLines: Array<{ speaker: string; text: string; isNarration: boolean }> = [];
          while (i < lines.length) {
            const bl = lines[i].trim();
            i++;
            if (bl === '[end_talk]') break;
            if (bl && !bl.startsWith('#')) {
              const d = parseDialogueLine(bl);
              branchLines.push({ speaker: d.speaker, text: d.text, isNarration: d.isNarration });
            }
          }
          branches[branchName] = branchLines;
        } else {
          break;
        }
      }
      data.minis[charId] = { openerLines, options, branches };
    } else if (cmd === 'improv_fallback') {
      const event = parts.slice(1).join(' ');
      let prompt = '';
      const options: ImprovFallbackEntry['options'] = [];
      while (i < lines.length) {
        const sub = lines[i].trim();
        if (!sub || sub.startsWith('#')) {
          i++;
          continue;
        }
        if (sub.startsWith('[')) break;
        if (sub.startsWith('?')) {
          prompt = sub.slice(1).trim();
        } else if (sub.startsWith('*')) {
          const m = sub.match(/^\*\s*(.+?)\s+\[(妙|可|砸)\]\s+(.+)$/);
          if (m) {
            const parsedReact = parseDialogueLine(m[3].trim());
            options.push({
              text: m[1].trim(),
              grade: m[2] as '妙' | '可' | '砸',
              reactionSpeaker: parsedReact.speaker,
              reactionText: parsedReact.text,
              isNarration: parsedReact.isNarration,
            });
          }
        }
        i++;
      }
      data.improvFallbacks[event] = { event, prompt, options };
    } else if (cmd === 'letter_fallback') {
      const mode = parts[1] as '报喜' | '报忧' | '撒谎';
      const buf: string[] = [];
      while (i < lines.length) {
        const sub = lines[i].trim();
        i++;
        if (sub === '[/letter_fallback]') break;
        if (sub) buf.push(sub);
      }
      data.letterFallbacks[mode] = buf.join('\n\n');
    } else if (cmd === 'rumor_pool') {
      let curBackstage = '';
      while (i < lines.length) {
        const sub = lines[i].trim();
        i++;
        if (sub === '[/rumor_pool]') break;
        if (sub.startsWith('后台：')) {
          curBackstage = sub.slice(3).trim();
        } else if (sub.startsWith('扇底：')) {
          data.rumorPool.push({
            backstage: curBackstage,
            fan: sub.slice(3).trim(),
          });
          curBackstage = '';
        }
      }
    } else if (cmd === 'api_error_lines') {
      while (i < lines.length) {
        const sub = lines[i].trim();
        i++;
        if (sub === '[/api_error_lines]') break;
        if (!sub) continue;
        const d = parseDialogueLine(sub);
        data.apiErrorLines.push({ text: d.text, isHint: d.isHint });
      }
    }
  }

  return data;
}
