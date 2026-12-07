import React, { useEffect, useRef, useState } from 'react';
import {
  ApiSettings,
  CharacterRelationStats,
  FanGestureName,
  FreeTalkTurn,
  GameConfig,
  GameState,
  MoodName,
  ParsedFallbackData,
} from '../types/game';
import { FAN_GESTURES } from '../engine/interpreter';
import { requestFarewell, requestFreeTalkTurn, requestMemorySummary } from '../engine/apiClient';
import { KButton, KCandleRow, KHeader, KInputbar, KProportionalFrame } from './ui/RococoPrimitives';
import { FreeTalkSummaryCard } from './FreeTalkSummaryCard';
import { Eye } from 'lucide-react';

interface FreeTalkOverlayProps {
  session: NonNullable<GameState['freeTalkSession']>;
  state: GameState;
  apiSettings: ApiSettings;
  fallback: ParsedFallbackData;
  config: GameConfig;
  almondCandyCount: number;
  topicLabels: string[];
  paused?: boolean;
  onUseCandy: () => void;
  onOpenSettings?: () => void;
  onUpdateSession: (
    updater: (prev: NonNullable<GameState['freeTalkSession']>) => NonNullable<GameState['freeTalkSession']>,
    statDelta?: Partial<CharacterRelationStats>
  ) => void;
  onFinishSession: (finalSession: NonNullable<GameState['freeTalkSession']>, memorySummary?: string) => void;
}

const WAIT_ACTIONS_BY_CHAR: Record<string, string[]> = {
  lucien: ['他把折扇合上一寸，垂眸掂量着词句', '他指尖顺着金边袖口轻轻摩挲了一下'],
  octave: ['他看着那支铅笔，没有马上接', '他指节轻轻点了一下谱纸空白处'],
  guy: ['他顺手正了正护腕上的银扣，没急着开口', '他微微侧过脸看了一眼远处的烛台'],
  hortense: ['她把柠檬黄折扇往唇边靠了半分，笑意未深未浅', '她抬手抿了一下耳边碎卷'],
  aunt_boirose: ['她扶了扶花边帽檐，眼神在你脸上打了个转', '她慢悠悠把小扇收拢搭在膝上'],
  baptiste: ['他摘下眼镜在袖口哈气擦了擦', '他伸手翻了一页卷起的旧本子'],
  ninon: ['她低头理了理围裙系带，脸颊还泛着点红', '她踮起脚往门廊外头飞快瞄了一眼'],
  pompadour: ['她端起青瓷小盏轻轻拨了拨浮沫', '她含笑望着壁炉火光，略停了半拍'],
};

const FEMALE_CHARS = new Set(['hortense', 'aunt_boirose', 'ninon', 'pompadour']);

/** B1: story-style sentence for a stat change, e.g. 「他差点露出了本来的样子（素颜 +3）」 */
function statNoteText(
  charId: string,
  delta: { trust?: number; special?: number; affection?: number },
  specialName: string
): string | null {
  const pron = FEMALE_CHARS.has(charId) ? '她' : '他';
  const fmt = (n: number) => (n > 0 ? `+${n}` : `${n}`);
  const parts: Array<{ key: 'trust' | 'special' | 'affection'; v: number; label: string }> = [];
  if (delta.trust) parts.push({ key: 'trust', v: delta.trust, label: '信任' });
  if (delta.special) parts.push({ key: 'special', v: delta.special, label: specialName || '专属' });
  if (delta.affection) parts.push({ key: 'affection', v: delta.affection, label: '好感' });
  if (parts.length === 0) return null;
  const main = [...parts].sort((a, b) => Math.abs(b.v) - Math.abs(a.v))[0];
  const up = main.v > 0;
  let sentence: string;
  if (main.key === 'trust') {
    sentence = up ? `${pron}说的比刚才多了一点` : `${pron}把刚要出口的话收了回去`;
  } else if (main.key === 'affection') {
    sentence = up ? `${pron}看你的眼神暖了些` : `${pron}的笑淡了一点`;
  } else if (charId === 'lucien') {
    sentence = up ? '他差点露出了本来的样子' : '他又把那层粉扑了回去';
  } else if (charId === 'octave') {
    sentence = up ? '他肯当面挑你的错了——这是认可' : '他退回了冬天镜子一样的客气';
  } else if (charId === 'guy') {
    sentence = up ? '他的拍子和你对上了半拍' : '他的拍子和你错开了';
  } else {
    sentence = up ? `${pron}离你近了一点` : `${pron}离你远了一点`;
  }
  return `${sentence}（${parts.map((p) => `${p.label} ${fmt(p.v)}`).join(' · ')}）`;
}

function clampDelta(curSessionDelta: number, add: number, min: number, max: number): number {
  const target = Math.max(min, Math.min(max, curSessionDelta + add));
  return target - curSessionDelta;
}

type Phase = 'talk' | 'farewell' | 'closing' | 'summary';

export const FreeTalkOverlay: React.FC<FreeTalkOverlayProps> = ({
  session,
  state,
  apiSettings,
  fallback,
  config,
  almondCandyCount,
  topicLabels,
  paused = false,
  onUseCandy,
  onOpenSettings,
  onUpdateSession,
  onFinishSession,
}) => {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [waitAction, setWaitAction] = useState('');
  const [waitSlowNotice, setWaitSlowNotice] = useState(false);
  const [flickerPhase, setFlickerPhase] = useState(false);
  const [dotStep, setDotStep] = useState(1);

  const [showThoughtIdx, setShowThoughtIdx] = useState<number | null>(null);
  const [miniMode, setMiniMode] = useState<boolean>(false);
  const [miniSelectedBranch, setMiniSelectedBranch] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>('talk');
  const [memo, setMemo] = useState<string | undefined>(undefined);
  const [fanPanelOpen, setFanPanelOpen] = useState(false);
  const [statNote, setStatNote] = useState<{ text: string; key: number } | null>(null);

  const requestGenRef = useRef(0);
  const openerStartedRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const charMeta = config.portraits.characters[session.charId];
  const charName = charMeta?.name || session.charId;
  const isLI = Boolean(charMeta?.loveInterest);
  const locName = config.locations[session.location]?.name || session.location;
  const relStats = state.stats.characters[session.charId] || {};
  const canInspectThought = isLI && (relStats.trust ?? 0) >= 30;
  const apiReady = Boolean(apiSettings.testedOk && apiSettings.apiKey.trim());

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [session.history.length, sending, waitSlowNotice, miniSelectedBranch, phase]);

  // Animated waiting dots & alternating candle flame (candle_2_v2 <-> candle_1_v2) while waiting
  useEffect(() => {
    if (!sending || paused) return;
    const t = window.setInterval(() => {
      setFlickerPhase((p) => !p);
      setDotStep((d) => (d % 3) + 1);
    }, 520);
    return () => window.clearInterval(t);
  }, [sending, paused]);

  useEffect(() => {
    if (!statNote) return;
    const t = window.setTimeout(() => setStatNote(null), 4300);
    return () => window.clearTimeout(t);
  }, [statNote]);

  const pickWaitAction = () => {
    const actions = WAIT_ACTIONS_BY_CHAR[session.charId] || ['他略停了停，像在琢磨怎么接这句'];
    setWaitAction(actions[Math.floor(Math.random() * actions.length)]);
    setWaitSlowNotice(false);
  };

  // B3: he speaks first — one opening line with an action, no candle, no stat change.
  useEffect(() => {
    if (!session.awaitingOpener || openerStartedRef.current) return;
    openerStartedRef.current = true;
    const myGen = ++requestGenRef.current;
    pickWaitAction();
    setSending(true);
    const slowTimer = window.setTimeout(() => {
      if (requestGenRef.current === myGen) setWaitSlowNotice(true);
    }, 12000);
    const fallbackOpener: FreeTalkTurn[] =
      session.openerFallback && session.openerFallback.length > 0
        ? session.openerFallback
        : [{ speaker: 'npc', text: `德·${state.profile.familyName}小姐，恰好在这里遇见你。` }];
    (async () => {
      const res = await requestFreeTalkTurn(
        apiSettings,
        session.charId,
        session.location,
        session.turnsLeft,
        topicLabels,
        [],
        `（你走近了${charName}，还没有开口。请${charName}先开口：action 写一个动作，speech 说一句开场白，结合今天发生的事或心里挂着的话题，停在等你回应的地方。这一句不改数值，delta 全部为 0，leave 为 false。）`,
        state,
        config,
        { timeoutMs: 16000, singleAttempt: true }
      );
      window.clearTimeout(slowTimer);
      if (requestGenRef.current !== myGen) return;
      setSending(false);
      setWaitSlowNotice(false);
      const turns: FreeTalkTurn[] = res
        ? [{ speaker: 'npc', text: res.speech, action: res.action, fan: res.fan, mood: res.mood, thought: res.thought }]
        : fallbackOpener;
      onUpdateSession((prev) => ({
        ...prev,
        history: [...turns, ...prev.history],
        latestMood: res ? (res.mood as MoodName) : prev.latestMood,
        awaitingOpener: false,
        openerFallback: undefined,
      }));
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyFallbackReply = (currentFailCount: number, isFirstTurn: boolean) => {
    const nextFailures = currentFailCount + 1;
    if (isFirstTurn && fallback.minis[session.charId]) {
      setMiniMode(true);
      onUpdateSession((prev) => ({ ...prev, consecutiveFailures: nextFailures }));
      return;
    }

    const moodKey = session.latestMood || '平静';
    const replyList =
      fallback.replies[session.charId]?.[moodKey] ||
      fallback.replies[session.charId]?.any ||
      fallback.replies[session.charId]?.平静;

    const fallbackTurns: FreeTalkTurn[] = [];
    if (replyList && replyList.length > 0) {
      const beat = replyList[Math.floor(Math.random() * replyList.length)];
      for (const b of beat) {
        fallbackTurns.push({
          speaker: b.isNarration ? 'narration' : 'npc',
          text: b.text,
          mood: session.latestMood,
          isFallback: true,
        });
      }
    } else {
      fallbackTurns.push({
        speaker: 'npc',
        text: '（他听着你的话点点头，烛火在铜盘里轻轻跳了一下。）',
        mood: session.latestMood,
        isFallback: true,
      });
    }

    onUpdateSession((prev) => ({
      ...prev,
      history: [...prev.history, ...fallbackTurns],
      consecutiveFailures: nextFailures,
    }));
  };

  const sendMessageToNpc = async (playerText: string, extraCandy = false) => {
    if (!playerText.trim() || sending || session.ended || phase !== 'talk') return;
    if (extraCandy && almondCandyCount > 0) {
      onUseCandy();
    }
    setFanPanelOpen(false);
    pickWaitAction();

    const playerTurn: FreeTalkTurn = { speaker: 'player', text: playerText.trim() };
    const nextHistory = [...session.history, playerTurn];
    onUpdateSession((prev) => ({ ...prev, history: nextHistory }));
    setInput('');
    setSending(true);

    const myGen = ++requestGenRef.current;
    const slowTimer = window.setTimeout(() => {
      if (requestGenRef.current === myGen) {
        setWaitSlowNotice(true);
      }
    }, 20000);

    // Attempt 1 (up to 20s)
    let aiRes = await requestFreeTalkTurn(
      apiSettings,
      session.charId,
      session.location,
      session.turnsLeft,
      topicLabels,
      session.history,
      playerText.trim(),
      state,
      config,
      { timeoutMs: 20000, singleAttempt: true }
    );

    if (requestGenRef.current !== myGen) {
      window.clearTimeout(slowTimer);
      return;
    }

    // Attempt 2: automatic single retry (another up to 20s) on first failure
    if (!aiRes) {
      setWaitSlowNotice(true);
      aiRes = await requestFreeTalkTurn(
        apiSettings,
        session.charId,
        session.location,
        session.turnsLeft,
        topicLabels,
        session.history,
        playerText.trim(),
        state,
        config,
        { timeoutMs: 20000, singleAttempt: true }
      );
    }

    window.clearTimeout(slowTimer);
    if (requestGenRef.current !== myGen) return;

    setSending(false);
    setWaitSlowNotice(false);

    if (!aiRes) {
      // Seamless fallback rendered normally as his speech, ZERO candle deducted
      applyFallbackReply(session.consecutiveFailures, !session.history.some((h) => h.speaker === 'player'));
      return;
    }

    const dTrust = isLI
      ? clampDelta(
          session.sessionDelta.trust,
          aiRes.delta.trust ?? 0,
          config.limits.deltaPerSessionMin,
          config.limits.deltaPerSessionMax
        )
      : 0;
    const dSpec = isLI
      ? clampDelta(
          session.sessionDelta.special,
          aiRes.delta.special ?? 0,
          config.limits.deltaPerSessionMin,
          config.limits.deltaPerSessionMax
        )
      : 0;
    const dAff = !isLI
      ? clampDelta(
          session.sessionDelta.affection,
          aiRes.delta.affection ?? 0,
          config.limits.deltaPerSessionMin,
          config.limits.deltaPerSessionMax
        )
      : 0;

    const deltaObj: Partial<CharacterRelationStats> = isLI
      ? { trust: dTrust, special: dSpec }
      : { affection: dAff };

    const npcTurn: FreeTalkTurn = {
      speaker: 'npc',
      text: aiRes.speech,
      action: aiRes.action,
      fan: aiRes.fan,
      mood: aiRes.mood,
      thought: aiRes.thought,
      delta: deltaObj,
    };

    const nextTurnsLeft = Math.max(0, session.turnsLeft - 1);
    const shouldEnd = aiRes.leave || nextTurnsLeft <= 0;

    const note = statNoteText(session.charId, deltaObj, charMeta?.specialName || '');
    if (note) setStatNote({ text: note, key: Date.now() });

    onUpdateSession(
      (prev) => ({
        ...prev,
        turnsLeft: nextTurnsLeft,
        history: [...prev.history, npcTurn],
        sessionDelta: {
          trust: prev.sessionDelta.trust + dTrust,
          special: prev.sessionDelta.special + dSpec,
          affection: prev.sessionDelta.affection + dAff,
        },
        consecutiveFailures: 0,
        latestMood: aiRes.mood as MoodName,
        latestThought: aiRes.thought,
        ended: shouldEnd,
        endReason: aiRes.leave ? `${charName}合上眼或转过身去` : nextTurnsLeft <= 0 ? '蜡烛齐齐熄灭' : undefined,
      }),
      deltaObj
    );
  };

  const handleUseFan = (gestureName: FanGestureName) => {
    const info = FAN_GESTURES.find((f) => f.name === gestureName);
    sendMessageToNpc(`（我打了个扇语「${gestureName}」：${info?.meaning || ''}）`);
  };

  const fallbackFarewellLine = (): string => {
    const list = fallback.leaves[session.charId];
    if (list && list.length > 0) return list[Math.floor(Math.random() * list.length)];
    return FEMALE_CHARS.has(session.charId) ? '她朝你点点头：「去吧，夜还长。」' : '他欠了欠身：「夜深了，小姐。」';
  };

  const playerSpoke = session.history.some((h) => h.speaker === 'player' && !h.isFallback);

  const handleLeave = async () => {
    if (phase !== 'talk') return;
    requestGenRef.current++;
    setFanPanelOpen(false);
    setMiniMode(false);

    // He already ended it (leave=true) or the candles ran out: no farewell call (spec 4.12).
    // The 回忆簿 page then comes from 【块6】 as before.
    if (session.ended) {
      setPhase('farewell');
      let summary: string | undefined;
      if (apiReady && playerSpoke) {
        pickWaitAction();
        setSending(true);
        const s = await requestMemorySummary(apiSettings, charName, session.history);
        setSending(false);
        if (s) summary = s;
      }
      setMemo(summary);
      setPhase('summary');
      return;
    }

    // 【块2b】 farewell: one call, no candle; the memo goes straight into 回忆簿.
    setPhase('farewell');
    pickWaitAction();
    setSending(true);
    const myGen = requestGenRef.current;
    const slowTimer = window.setTimeout(() => {
      if (requestGenRef.current === myGen) setWaitSlowNotice(true);
    }, 12000);
    const res = apiReady
      ? await requestFarewell(apiSettings, session.charId, session.location, topicLabels, session.history, state, config, 20000)
      : null;
    window.clearTimeout(slowTimer);
    setSending(false);
    setWaitSlowNotice(false);
    const turn: FreeTalkTurn = res
      ? { speaker: 'npc', text: res.speech, action: res.action, mood: res.mood, isFarewell: true }
      : { speaker: 'npc', text: fallbackFarewellLine(), isFarewell: true, isFallback: true };
    setMemo(res && res.memo ? res.memo : undefined);
    onUpdateSession((prev) => ({
      ...prev,
      history: [...prev.history, turn],
      latestMood: res ? res.mood : prev.latestMood,
      ended: true,
    }));
    setPhase('closing');
  };

  const miniData = fallback.minis[session.charId];

  const fmtSigned = (n: number) => (n >= 0 ? `+${n}` : `${n}`);
  const deltaSummaryParts: string[] = isLI
    ? [`信任 ${fmtSigned(session.sessionDelta.trust)}`, `${charMeta?.specialName || '专属'} ${fmtSigned(session.sessionDelta.special)}`]
    : [`好感 ${fmtSigned(session.sessionDelta.affection)}`];

  const inputLocked = sending || session.ended || phase !== 'talk';

  return (
    <div
      onClick={phase === 'closing' ? () => setPhase('summary') : undefined}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 64,
        background: 'rgba(18, 10, 12, 0.78)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '10px 2.4% 12px',
        color: '#4A3226',
        cursor: phase === 'closing' ? 'pointer' : undefined,
      }}
    >
      {/* A3: portrait reaches the bottom edge, under the input bar */}
      <div
        className="pointer-events-none"
        style={{
          position: 'absolute',
          right: '2%',
          bottom: 0,
          width: '42%',
          height: '90%',
          zIndex: 1,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: '4% -6% 0',
            background: 'radial-gradient(circle at 50% 42%, rgba(247,238,223,0.28) 0%, transparent 70%)',
          }}
        />
        <img
          src={charMeta?.src || './assets/portraits/lucien_cut.png'}
          alt={charName}
          draggable={false}
          style={{
            position: 'relative',
            height: '100%',
            width: 'auto',
            maxWidth: '100%',
            objectFit: 'contain',
            objectPosition: 'bottom center',
            filter: 'drop-shadow(0 12px 28px rgba(0,0,0,0.55))',
          }}
        />
      </div>

      {/* Top sticky alert ONLY after 3 consecutive fallback failures */}
      {session.consecutiveFailures >= 3 && (
        <div
          style={{
            position: 'absolute',
            top: 56,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 20,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '7px 18px',
            minWidth: 320,
            backgroundImage: 'url("./assets/ui/k/k_note_cream.png")',
            backgroundSize: '100% 100%',
            fontSize: 12.5,
            fontWeight: 700,
            color: '#8E4A57',
            boxShadow: '0 6px 20px rgba(0,0,0,0.35)',
          }}
        >
          <span>后台的信差走丢了，去后台设置看看钥匙？</span>
          {onOpenSettings && (
            <KButton variant="short-pink" minWidthPx={76} heightPx={26} style={{ fontSize: 11.5 }} onClick={onOpenSettings}>
              去后台
            </KButton>
          )}
        </div>
      )}

      {/* Top row: header plaque + session delta tag (A1: moved outside the panel) + candles */}
      <div style={{ position: 'relative', zIndex: 3, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
          <KHeader>
            <img src="./assets/ui/titles/tt_xiantan.png" alt="闲谈" style={{ height: 22, objectFit: 'contain' }} />
            <span style={{ marginLeft: 10, fontSize: 15, fontWeight: 700, whiteSpace: 'nowrap' }}>
              {locName} · 与{charName}
            </span>
          </KHeader>
          <div
            style={{
              position: 'relative',
              flex: 'none',
              minWidth: 160,
              height: 45,
              padding: '0 18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              whiteSpace: 'nowrap',
              fontSize: 13,
              fontWeight: 700,
              color: '#4A3226',
              backgroundImage: 'url("./assets/ui/k/k_btn_short_cream.png")',
              backgroundSize: '100% 100%',
            }}
          >
            {deltaSummaryParts.join(' · ')}
            {statNote && (
              <div
                key={statNote.key}
                className="stat-note-float"
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 6px)',
                  left: '50%',
                  zIndex: 30,
                  whiteSpace: 'nowrap',
                  padding: '9px 20px',
                  fontSize: 13.5,
                  fontWeight: 600,
                  fontStyle: 'italic',
                  color: '#8E4A57',
                  backgroundImage: 'url("./assets/ui/k/k_note_cream.png")',
                  backgroundSize: '100% 100%',
                  boxShadow: '0 6px 18px rgba(0,0,0,0.35)',
                }}
              >
                {statNote.text}
              </div>
            )}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '4px 12px',
            borderRadius: 999,
            background: 'rgba(247, 238, 223, 0.92)',
            border: '1px solid #C9A35E',
          }}
        >
          <KCandleRow turnsLeft={session.turnsLeft} maxTurns={session.maxTurns} size={20} flickerPhase={flickerPhase} />
          <span style={{ fontSize: 12, fontWeight: 700, color: '#8E4A57' }}>还剩 {session.turnsLeft} 句</span>
        </div>
      </div>

      {/* Main body: letter panel on the left (portrait lives in its own layer to the right) */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          flex: 1,
          minHeight: 0,
          width: 'min(620px, 54%)',
          display: 'flex',
          flexDirection: 'column',
          margin: '8px 0',
        }}
      >
        {/* A1: k_letter as 9-slice so the corner roses render at ~70%; text keeps 97px L/R, 87px T/B */}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
            borderStyle: 'solid',
            borderColor: 'transparent',
            borderWidth: '70px 84px',
            borderImageSource: 'url("./assets/ui/k/k_letter.png")',
            borderImageSlice: '100 120 100 120 fill',
            borderImageWidth: '70px 84px',
            borderImageRepeat: 'stretch',
          }}
        >
          <div
            ref={scrollRef}
            className="parchment-scroll"
            style={{
              flex: 1,
              minHeight: 0,
              margin: '17px 13px',
              padding: '14px 6px 14px 0',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              WebkitMaskImage: 'linear-gradient(to bottom, transparent 0, #000 24px, #000 calc(100% - 24px), transparent 100%)',
              maskImage: 'linear-gradient(to bottom, transparent 0, #000 24px, #000 calc(100% - 24px), transparent 100%)',
            }}
          >
            {session.history.map((h, i) => (
              <div
                key={i}
                style={{
                  alignSelf: h.speaker === 'player' ? 'flex-end' : h.speaker === 'narration' ? 'center' : 'flex-start',
                  maxWidth: h.speaker === 'narration' ? '92%' : '86%',
                  padding: h.speaker === 'narration' ? '4px 10px' : '7px 12px',
                  borderRadius: 8,
                  background:
                    h.speaker === 'player'
                      ? 'rgba(231, 185, 180, 0.42)'
                      : h.speaker === 'narration'
                      ? 'transparent'
                      : 'rgba(255, 252, 245, 0.92)',
                  border: h.speaker === 'narration' ? 'none' : '1px solid rgba(168,128,63,0.42)',
                  fontSize: 13.5,
                  lineHeight: 1.55,
                  fontStyle: h.speaker === 'narration' ? 'italic' : 'normal',
                }}
              >
                {h.speaker === 'npc' && h.action && (
                  <div style={{ fontSize: 12, color: '#6E5446', fontStyle: 'italic', marginBottom: 2 }}>（{h.action}）</div>
                )}
                <div>
                  {h.speaker === 'player' ? '你：' : h.speaker === 'npc' ? `${charName}：` : ''}
                  {h.text}
                </div>
                {h.fan && h.fan !== '无' && (
                  <div style={{ fontSize: 11.5, color: '#8E4A57', marginTop: 2 }}>✦ 对方扇语：{h.fan}</div>
                )}
                {h.speaker === 'npc' && h.thought && canInspectThought && (
                  <div style={{ marginTop: 3 }}>
                    <button
                      type="button"
                      onClick={() => setShowThoughtIdx(showThoughtIdx === i ? null : i)}
                      style={{
                        background: 'none',
                        border: 0,
                        padding: 0,
                        fontSize: 11.5,
                        color: '#8E4A57',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 3,
                      }}
                    >
                      <Eye size={12} /> {showThoughtIdx === i ? `心底：${h.thought}` : '看他神色背后的心念'}
                    </button>
                  </div>
                )}
              </div>
            ))}

            {/* Board 003b_FreeTalkWaiting pending state with silent action & 3-dot animation */}
            {sending && (
              <div
                style={{
                  alignSelf: 'flex-start',
                  maxWidth: '88%',
                  padding: '7px 12px',
                  borderRadius: 8,
                  background: 'rgba(255, 252, 245, 0.88)',
                  border: '1px solid rgba(168,128,63,0.4)',
                  fontSize: 13.5,
                  lineHeight: 1.6,
                }}
              >
                <div>
                  <strong style={{ color: '#4A3226' }}>{charName}</strong>{' '}
                  <span style={{ fontStyle: 'italic', color: '#6E5446' }}>{waitAction}</span>
                  <span style={{ marginLeft: 4, letterSpacing: '0.15em', color: '#8E4A57', fontWeight: 700 }}>
                    {'·'.repeat(dotStep)}
                  </span>
                </div>
                {waitSlowNotice && <div style={{ fontSize: 11.5, color: '#8C7466', marginTop: 4 }}>后台的信差还在路上……</div>}
              </div>
            )}

            {miniMode && miniData && !miniSelectedBranch && phase === 'talk' && (
              <div style={{ background: 'rgba(247,238,223,0.95)', border: '1px solid #C9A35E', borderRadius: 8, padding: 10 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: '#8E4A57', marginBottom: 6 }}>你可以顺势接一句：</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  {miniData.options.map((opt, idx) => (
                    <KButton
                      key={idx}
                      variant="long-cream"
                      heightPx={30}
                      onClick={() => {
                        setMiniSelectedBranch(opt.target);
                        const lines = miniData.branches[opt.target] || [];
                        const appended: FreeTalkTurn[] = [
                          { speaker: 'player', text: opt.text, isFallback: true },
                          ...lines.map((l) => ({
                            speaker: (l.isNarration ? 'narration' : 'npc') as 'narration' | 'npc',
                            text: l.text,
                            isFallback: true,
                          })),
                        ];
                        onUpdateSession((prev) => ({ ...prev, history: [...prev.history, ...appended] }));
                      }}
                    >
                      {opt.text}
                    </KButton>
                  ))}
                </div>
              </div>
            )}

            {session.ended && phase === 'talk' && (
              <div
                style={{
                  textAlign: 'center',
                  padding: '6px 10px',
                  borderRadius: 6,
                  background: 'rgba(231,185,180,0.3)',
                  color: '#8E4A57',
                  fontSize: 12.5,
                  fontWeight: 700,
                }}
              >
                {session.endReason || '今夜闲谈至此。'} · 点「告辞」起身
              </div>
            )}

            {phase === 'closing' && (
              <div style={{ textAlign: 'center', fontSize: 12.5, color: '#8E4A57', fontWeight: 700, marginTop: 2 }}>
                点一下，结束今夜的闲谈 ▸
              </div>
            )}
          </div>
        </div>

        {almondCandyCount > 0 && !session.ended && phase === 'talk' && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 6 }}>
            <KButton
              type="button"
              variant="short-cream"
              minWidthPx={126}
              heightPx={30}
              style={{ fontSize: 11.5 }}
              disabled={sending}
              onClick={() => sendMessageToNpc('（从袖袋里摸出一颗裹着银纸的杏仁糖，顺手递过去）', true)}
            >
              递杏仁糖（余{almondCandyCount}）
            </KButton>
          </div>
        )}
      </div>

      {/* A2: fan gestures open from a plaque button left of 「你说」 */}
      {fanPanelOpen && state.knownFans.length > 0 && (
        <div
          className="modal-animate"
          style={{
            position: 'absolute',
            left: '2.4%',
            bottom: 92,
            zIndex: 6,
            display: 'flex',
            gap: 14,
            padding: '12px 18px 10px',
            borderRadius: 10,
            background: 'rgba(247, 238, 223, 0.96)',
            border: '1.5px solid #C9A35E',
            boxShadow: '0 8px 22px rgba(0,0,0,0.4)',
          }}
        >
          {state.knownFans.map((gName) => {
            const f = FAN_GESTURES.find((x) => x.name === gName);
            return (
              <button
                key={gName}
                type="button"
                disabled={inputLocked}
                onClick={() => handleUseFan(gName)}
                title={`${gName}：${f?.meaning || ''}`}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 4,
                  background: 'none',
                  border: 0,
                  padding: 0,
                  cursor: inputLocked ? 'not-allowed' : 'pointer',
                  opacity: inputLocked ? 0.55 : 1,
                }}
              >
                <span
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: '50%',
                    border: '1.5px solid #C9A35E',
                    background: '#FFFCF5',
                    padding: 5,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {f && <img src={f.icon} alt={gName} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />}
                </span>
                <span style={{ fontSize: 11.5, color: '#4A3226', whiteSpace: 'nowrap' }}>{gName}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Bottom Input Bar (k_inputbar 9-slice, inputs disabled while waiting) */}
      <KInputbar tabLabel="你说" style={{ position: 'relative', zIndex: 4, marginTop: 30 }}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessageToNpc(input);
          }}
          style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10 }}
        >
          {state.knownFans.length > 0 && (
            <KButton
              type="button"
              variant={fanPanelOpen ? 'short-pink' : 'short-cream'}
              minWidthPx={92}
              heightPx={34}
              disabled={inputLocked}
              onClick={() => setFanPanelOpen((v) => !v)}
            >
              打扇语
            </KButton>
          )}
          <input
            className="rococo-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              phase !== 'talk'
                ? '……'
                : sending
                ? '他在想……'
                : session.ended
                ? '今夜话题已收，请起身告辞…'
                : `说点什么，或者写下你的动作，比如（把手炉推过去）`
            }
            disabled={inputLocked}
            style={{ flex: 1, padding: '6px 10px' }}
          />
          <KButton type="submit" variant="short-pink" minWidthPx={90} heightPx={34} disabled={inputLocked || !input.trim()}>
            说出口
          </KButton>
          <KButton
            type="button"
            variant="short-cream"
            minWidthPx={90}
            heightPx={34}
            disabled={phase !== 'talk' || Boolean(session.awaitingOpener)}
            onClick={handleLeave}
          >
            告辞
          </KButton>
        </form>
      </KInputbar>

      {phase === 'summary' && (
        <FreeTalkSummaryCard session={session} config={config} memo={memo} onClose={() => onFinishSession(session, memo)} />
      )}
    </div>
  );
};

export const FreeTalkChoiceModal: React.FC<{
  options: string[];
  locationName: string;
  config: GameConfig;
  talkedToday: string[];
  onSelect: (charId: string) => void;
}> = ({ options, locationName, config, talkedToday, onSelect }) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      zIndex: 63,
      background: 'rgba(18, 10, 12, 0.74)',
      backdropFilter: 'blur(4px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 16,
    }}
  >
    <div style={{ width: 'min(520px, 94vw)' }}>
      <KProportionalFrame
        kind="playbill2"
        style={{ width: '100%' }}
        paddingOverride="15.5% 12% 12% 12%"
        contentClassName="flex flex-col items-center justify-start text-center"
      >
        {/* 测试记录5 三-1: title alone inside the shell plaque, the hint below the plaque */}
        <div>
          <div style={{ fontSize: 15.5, fontWeight: 700, color: '#8E4A57', whiteSpace: 'nowrap' }}>此刻在{locationName}</div>
          <div style={{ fontSize: 12, color: '#6E5446', marginTop: 30 }}>择一人靠近搭话（今日已聊者仅能旁观）</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5, width: '100%', margin: '12px 0 0' }}>
          {options.map((cid) => {
            const c = config.portraits.characters[cid];
            const done = talkedToday.includes(cid);
            return (
              <KButton
                key={cid}
                variant={done ? 'long-cream' : 'long-pink'}
                heightPx={32}
                disabled={done}
                onClick={() => onSelect(cid)}
              >
                {c?.name || cid} · {c?.roleTitle || '剧团同仁'}{done ? '（今日已谈）' : ''}
              </KButton>
            );
          })}
        </div>
      </KProportionalFrame>
    </div>
  </div>
);
