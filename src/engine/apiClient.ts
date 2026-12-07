import {
  ApiSettings,
  CharacterRelationStats,
  FreeTalkTurn,
  GameConfig,
  GameState,
  LocationId,
  MoodName,
} from '../types/game';
import {
  buildFreeTalkSystemPrompt,
  buildImprovSystemPrompt,
  buildLetterSystemPrompt,
  buildMemorySummaryPrompt,
} from '../data/prompts';

export interface FreeTalkAIResponse {
  speech: string;
  action: string;
  fan: string;
  mood: MoodName;
  delta: CharacterRelationStats;
  thought: string;
  leave: boolean;
}

export interface ImprovAIResponse {
  grade: '妙' | '可' | '砸';
  audience: string;
  partner: string;
}

const VALID_MOODS = new Set<MoodName>(['平静', '笑', '窘', '冷', '动容', '恼']);

function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

function extractJsonObject(raw: string): Record<string, unknown> | null {
  const cleaned = raw.trim();
  try {
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function callChatCompletion(
  settings: ApiSettings,
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
  timeoutMs = 28000,
  maxTokens = 450
): Promise<string> {
  const baseUrl = normalizeBaseUrl(settings.baseUrl || 'https://api.deepseek.com/v1');
  const endpoint = baseUrl.endsWith('/chat/completions') ? baseUrl : `${baseUrl}/chat/completions`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: settings.model.trim() || 'deepseek-chat',
        messages,
        temperature: 0.85,
        max_tokens: maxTokens,
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status}: ${errBody.slice(0, 180) || res.statusText}`);
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data?.choices?.[0]?.message?.content;
    if (!content) throw new Error('API 未返回有效文本内容');
    return content;
  } finally {
    clearTimeout(timer);
  }
}

export async function testApiConnection(
  settings: ApiSettings
): Promise<{ ok: boolean; message: string; latencyMs?: number }> {
  if (!settings.apiKey.trim()) {
    return { ok: false, message: '请先填写 API Key。' };
  }
  const t0 = performance.now();
  try {
    const reply = await callChatCompletion(
      settings,
      [
        { role: 'system', content: '你是一个测试连通性的助手，请仅回复一个JSON：{"ok":true}' },
        { role: 'user', content: 'ping' },
      ],
      15000,
      40
    );
    const latencyMs = Math.round(performance.now() - t0);
    if (reply.trim()) {
      return {
        ok: true,
        latencyMs,
        message: `✓ 连接成功 用时 ${(latencyMs / 1000).toFixed(1)} 秒`,
      };
    }
    return { ok: false, message: '连接异常：返回内容为空。' };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, message: `连接失败：${msg}` };
  }
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export async function requestFreeTalkTurn(
  settings: ApiSettings,
  charId: string,
  location: LocationId,
  turnsLeft: number,
  drawnTopicLabels: string[],
  history: FreeTalkTurn[],
  playerMessage: string,
  state: GameState,
  config: GameConfig,
  options?: { timeoutMs?: number; singleAttempt?: boolean }
): Promise<FreeTalkAIResponse | null> {
  if (!settings.apiKey.trim()) return null;

  const isLI = config.portraits.characters[charId]?.loveInterest;
  const systemPrompt = buildFreeTalkSystemPrompt(charId, location, turnsLeft, drawnTopicLabels, state, config);
  const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
    { role: 'system', content: systemPrompt },
  ];

  for (const h of history.slice(-12)) {
    if (h.speaker === 'player') {
      messages.push({ role: 'user', content: h.text });
    } else if (h.speaker === 'npc') {
      messages.push({
        role: 'assistant',
        content: JSON.stringify({
          speech: h.text,
          action: h.action || '',
          fan: h.fan || '无',
          mood: h.mood || '平静',
          delta: isLI ? { trust: 0, special: 0 } : { affection: 0 },
          thought: h.thought || '',
          leave: false,
        }),
      });
    }
  }
  messages.push({ role: 'user', content: playerMessage });

  const maxAttempts = options?.singleAttempt ? 1 : 2;
  const reqTimeout = options?.timeoutMs ?? Math.min(config.apiDefaults.timeoutMs, 20000);

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const raw = await callChatCompletion(settings, messages, reqTimeout, 420);
      const parsed = extractJsonObject(raw);
      if (!parsed || typeof parsed.speech !== 'string') {
        if (attempt + 1 < maxAttempts) {
          messages.push({ role: 'assistant', content: raw });
          messages.push({
            role: 'user',
            content: '请严格只输出一个合法 JSON 对象，字段包含 speech, action, fan, mood, delta, thought, leave。',
          });
          continue;
        }
        return null;
      }

      const rawDelta = (parsed.delta as Record<string, unknown>) || {};
      const moodCandidate = String(parsed.mood || '平静') as MoodName;
      const delta: CharacterRelationStats = isLI
        ? {
            trust: clamp(Math.round(Number(rawDelta.trust) || 0), config.limits.deltaPerTurnMin, config.limits.deltaPerTurnMax),
            special: clamp(
              Math.round(Number(rawDelta.special ?? rawDelta.affection) || 0),
              config.limits.deltaPerTurnMin,
              config.limits.deltaPerTurnMax
            ),
          }
        : {
            affection: clamp(
              Math.round(Number(rawDelta.affection) || 0),
              config.limits.deltaPerTurnMin,
              config.limits.deltaPerTurnMax
            ),
          };

      return {
        speech: String(parsed.speech).slice(0, 160),
        action: typeof parsed.action === 'string' ? parsed.action.slice(0, 90) : '',
        fan: typeof parsed.fan === 'string' ? parsed.fan : '无',
        mood: VALID_MOODS.has(moodCandidate) ? moodCandidate : '平静',
        delta,
        thought: typeof parsed.thought === 'string' ? parsed.thought.slice(0, 48) : '',
        leave: Boolean(parsed.leave),
      };
    } catch {
      if (attempt === 1) return null;
    }
  }
  return null;
}

export interface FarewellAIResponse {
  speech: string;
  action: string;
  mood: MoodName;
  memo: string;
}

/** 【块2b】送别：玩家点「告辞」时调用一次，不扣蜡烛。返回送别句 + 回忆簿 memo。 */
export async function requestFarewell(
  settings: ApiSettings,
  charId: string,
  location: LocationId,
  drawnTopicLabels: string[],
  history: FreeTalkTurn[],
  state: GameState,
  config: GameConfig,
  timeoutMs = 16000
): Promise<FarewellAIResponse | null> {
  if (!settings.apiKey.trim()) return null;
  const systemPrompt = buildFreeTalkSystemPrompt(charId, location, 0, drawnTopicLabels, state, config, 'farewell');
  const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
    { role: 'system', content: systemPrompt },
  ];
  for (const h of history.slice(-12)) {
    if (h.speaker === 'player') messages.push({ role: 'user', content: h.text });
    else if (h.speaker === 'npc')
      messages.push({ role: 'assistant', content: JSON.stringify({ speech: h.text, action: h.action || '' }) });
  }
  messages.push({ role: 'user', content: '（玩家行礼告辞）' });
  try {
    const raw = await callChatCompletion(settings, messages, timeoutMs, 200);
    const parsed = extractJsonObject(raw);
    if (!parsed || typeof parsed.speech !== 'string' || !parsed.speech.trim()) return null;
    const moodCandidate = String(parsed.mood || '平静') as MoodName;
    return {
      speech: parsed.speech.trim().slice(0, 60),
      action: typeof parsed.action === 'string' ? parsed.action.trim().slice(0, 45) : '',
      mood: VALID_MOODS.has(moodCandidate) ? moodCandidate : '平静',
      memo: typeof parsed.memo === 'string' ? parsed.memo.trim().slice(0, 45) : '',
    };
  } catch {
    return null;
  }
}

export async function requestMemorySummary(
  settings: ApiSettings,
  charName: string,
  history: FreeTalkTurn[]
): Promise<string | null> {
  if (!settings.apiKey.trim() || history.length < 2) return null;
  const sys = buildMemorySummaryPrompt(charName);
  const transcript = history
    .map((h) => (h.speaker === 'player' ? `玩家：${h.text}` : `${charName}：${h.text}`))
    .join('\n');
  try {
    const raw = await callChatCompletion(
      settings,
      [
        { role: 'system', content: sys },
        { role: 'user', content: `以下是刚才的对话记录：\n${transcript}` },
      ],
      16000,
      120
    );
    const parsed = extractJsonObject(raw);
    if (parsed && typeof parsed.memo === 'string' && parsed.memo.trim()) {
      return parsed.memo.trim().slice(0, 45);
    }
  } catch {
    return null;
  }
  return null;
}

export async function requestImprovJudgment(
  settings: ApiSettings,
  eventDesc: string,
  playerInput: string,
  state: GameState
): Promise<ImprovAIResponse | null> {
  if (!settings.apiKey.trim()) return null;
  const sys = buildImprovSystemPrompt(eventDesc, playerInput, state);
  const msgs: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
    { role: 'system', content: sys },
    { role: 'user', content: `玩家当场救场：${playerInput}` },
  ];

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const raw = await callChatCompletion(settings, msgs, 22000, 260);
      const parsed = extractJsonObject(raw);
      if (!parsed || typeof parsed.grade !== 'string') {
        if (attempt === 0) {
          msgs.push({ role: 'assistant', content: raw });
          msgs.push({ role: 'user', content: '请只输出合法 JSON：{"grade":"可","audience":"","partner":""}' });
          continue;
        }
        return null;
      }
      const g = parsed.grade.trim();
      const grade: '妙' | '可' | '砸' = g === '妙' || g === '可' || g === '砸' ? g : '可';
      return {
        grade,
        audience: typeof parsed.audience === 'string' ? parsed.audience : '前排的扇子停了片刻。',
        partner: typeof parsed.partner === 'string' ? parsed.partner : '台上的搭档迅速接上了下一拍。',
      };
    } catch {
      if (attempt === 1) return null;
    }
  }
  return null;
}

export async function requestLetterMotherOpening(
  settings: ApiSettings,
  playerReply: string,
  state: GameState
): Promise<string | null> {
  if (!settings.apiKey.trim()) return null;
  const sys = buildLetterSystemPrompt(playerReply, state);
  const msgs: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
    { role: 'system', content: sys },
    { role: 'user', content: `玩家的家书回信：${playerReply}` },
  ];
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const raw = await callChatCompletion(settings, msgs, 25000, 480);
      const parsed = extractJsonObject(raw);
      if (parsed && typeof parsed.letter === 'string' && parsed.letter.trim()) {
        return parsed.letter.trim();
      }
    } catch {
      if (attempt === 1) return null;
    }
  }
  return null;
}
