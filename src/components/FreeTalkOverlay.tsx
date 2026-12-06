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
import { requestFreeTalkTurn, requestMemorySummary } from '../engine/apiClient';
import { KButton, KCandleRow, KHeader, KInputbar, KProportionalFrame } from './ui/RococoPrimitives';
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

function clampDelta(curSessionDelta: number, add: number, min: number, max: number): number {
  const target = Math.max(min, Math.min(max, curSessionDelta + add));
  return target - curSessionDelta;
}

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
  const [summarizing, setSummarizing] = useState(false);

  const requestGenRef = useRef(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const charMeta = config.portraits.characters[session.charId];
  const charName = charMeta?.name || session.charId;
  const isLI = Boolean(charMeta?.loveInterest);
  const locName = config.locations[session.location]?.name || session.location;
  const relStats = state.stats.characters[session.charId] || {};
  const canInspectThought = isLI && (relStats.trust ?? 0) >= 30;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [session.history.length, sending, waitSlowNotice, miniSelectedBranch]);

  // Animated waiting dots & alternating candle flame (candle_2_v2 <-> candle_1_v2) while waiting
  useEffect(() => {
    if (!sending || paused) return;
    const t = window.setInterval(() => {
      setFlickerPhase((p) => !p);
      setDotStep((d) => (d % 3) + 1);
    }, 520);
    return () => window.clearInterval(t);
  }, [sending, paused]);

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
    if (!playerText.trim() || sending || session.ended) return;
    if (extraCandy && almondCandyCount > 0) {
      onUseCandy();
    }

    const actions = WAIT_ACTIONS_BY_CHAR[session.charId] || ['他略停了停，像在琢磨怎么接这句'];
    setWaitAction(actions[Math.floor(Math.random() * actions.length)]);
    setWaitSlowNotice(false);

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
      applyFallbackReply(session.consecutiveFailures, session.history.length === 0);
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

    const npcTurn: FreeTalkTurn = {
      speaker: 'npc',
      text: aiRes.speech,
      action: aiRes.action,
      fan: aiRes.fan,
      mood: aiRes.mood,
      thought: aiRes.thought,
    };

    const nextTurnsLeft = Math.max(0, session.turnsLeft - 1);
    const shouldEnd = aiRes.leave || nextTurnsLeft <= 0;

    const deltaObj: Partial<CharacterRelationStats> = isLI
      ? { trust: dTrust, special: dSpec }
      : { affection: dAff };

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

  const handleLeave = async () => {
    if (summarizing) return;
    requestGenRef.current++;
    setSending(false);
    setSummarizing(true);
    let summary: string | undefined;
    if (apiSettings.testedOk && apiSettings.apiKey && session.history.some((h) => h.speaker === 'player' && !h.isFallback)) {
      const s = await requestMemorySummary(apiSettings, charName, session.history);
      if (s) summary = s;
    }
    setSummarizing(false);
    onFinishSession(session, summary);
  };

  const miniData = fallback.minis[session.charId];

  const deltaSummaryParts: string[] = [];
  if (isLI) {
    deltaSummaryParts.push(`信任 ${session.sessionDelta.trust >= 0 ? `+${session.sessionDelta.trust}` : session.sessionDelta.trust}`);
    deltaSummaryParts.push(`${charMeta?.specialName || '偏心'} ${session.sessionDelta.special >= 0 ? `+${session.sessionDelta.special}` : session.sessionDelta.special}`);
  } else {
    deltaSummaryParts.push(`好感 ${session.sessionDelta.affection >= 0 ? `+${session.sessionDelta.affection}` : session.sessionDelta.affection}`);
  }

  return (
    <div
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
      }}
    >
      {/* Top sticky alert ONLY after 3 consecutive fallback failures */}
      {session.consecutiveFailures >= 3 && (
        <div
          className="modal-animate"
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

      {/* Top row: Header (tt_幕间闲谈) + 8 Burning Candles with flicker */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <KHeader>
          <img src="./assets/ui/titles/tt_xiantan.png" alt="闲谈" style={{ height: 22, objectFit: 'contain' }} />
          <span style={{ marginLeft: 10, fontSize: 15, fontWeight: 700 }}>
            {locName} · 与{charName}
          </span>
        </KHeader>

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
          <span style={{ fontSize: 12, fontWeight: 700, color: '#8E4A57' }}>
            还剩 {session.turnsLeft} 句
          </span>
        </div>
      </div>

      {/* Main Split Body */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.35fr) minmax(200px, 0.78fr)',
          gap: 14,
          alignItems: 'stretch',
          margin: '8px 0',
        }}
      >
        <div style={{ position: 'relative', minHeight: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div
            style={{
              position: 'absolute',
              top: 8,
              right: 16,
              zIndex: 12,
              padding: '4px 12px',
              minWidth: 132,
              textAlign: 'center',
              fontSize: 11.5,
              fontWeight: 700,
              color: '#4A3226',
              backgroundImage: 'url("./assets/ui/k/k_note_cream.png")',
              backgroundSize: '100% 100%',
            }}
          >
            {deltaSummaryParts.join(' · ')}
          </div>

          <KProportionalFrame
            kind="letter"
            style={{ width: '100%', maxHeight: 'calc(100% - 46px)' }}
            paddingOverride="8.5% 8% 8% 8%"
            contentClassName="flex flex-col"
          >
            <div style={{ fontSize: 12, color: '#8E4A57', fontWeight: 700, marginBottom: 4 }}>
              神色：{session.latestMood} · 今日可聊：{topicLabels.join(' / ')}
            </div>

            <div
              ref={scrollRef}
              className="parchment-scroll"
              style={{
                flex: 1,
                minHeight: 0,
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                paddingRight: 6,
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
                    <div style={{ fontSize: 12, color: '#6E5446', fontStyle: 'italic', marginBottom: 2 }}>
                      （{h.action}）
                    </div>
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
                  {waitSlowNotice && (
                    <div style={{ fontSize: 11.5, color: '#8C7466', marginTop: 4 }}>
                      后台的信差还在路上……
                    </div>
                  )}
                </div>
              )}

              {miniMode && miniData && !miniSelectedBranch && (
                <div style={{ background: 'rgba(247,238,223,0.95)', border: '1px solid #C9A35E', borderRadius: 8, padding: 10 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: '#8E4A57', marginBottom: 6 }}>
                    你可以顺势接一句：
                  </div>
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

              {session.ended && (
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
                  {session.endReason || '今夜闲谈至此。'}
                </div>
              )}
            </div>
          </KProportionalFrame>

          {/* Bottom-left circular Fan buttons */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 11.5, color: '#F7EEDF', fontWeight: 600 }}>打扇语：</span>
              {state.knownFans.map((gName) => {
                const f = FAN_GESTURES.find((x) => x.name === gName);
                return (
                  <button
                    key={gName}
                    type="button"
                    disabled={sending || session.ended}
                    onClick={() => handleUseFan(gName)}
                    title={`${gName}：${f?.meaning || ''}`}
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: '50%',
                      border: '1.5px solid #C9A35E',
                      background: 'rgba(247, 238, 223, 0.94)',
                      cursor: sending || session.ended ? 'not-allowed' : 'pointer',
                      padding: 4,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {f && <img src={f.icon} alt={gName} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />}
                  </button>
                );
              })}
            </div>

            {almondCandyCount > 0 && !session.ended && (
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
            )}
          </div>
        </div>

        {/* Right Character Portrait */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          <div
            className="pointer-events-none"
            style={{
              position: 'absolute',
              inset: '4% -10%',
              background: 'radial-gradient(circle at 50% 42%, rgba(247,238,223,0.28) 0%, transparent 70%)',
            }}
          />
          <img
            src={charMeta?.src || './assets/portraits/lucien_cut.png'}
            alt={charName}
            draggable={false}
            style={{
              position: 'relative',
              zIndex: 2,
              maxHeight: '95%',
              width: 'auto',
              objectFit: 'contain',
              filter: 'drop-shadow(0 12px 28px rgba(0,0,0,0.55))',
            }}
          />
        </div>
      </div>

      {/* Bottom Input Bar (k_inputbar 9-slice, inputs disabled while waiting, 告辞 remains clickable) */}
      <KInputbar>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessageToNpc(input);
          }}
          style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10 }}
        >
          <span style={{ fontSize: 14, fontWeight: 700, whiteSpace: 'nowrap', color: '#4A3226' }}>你说：</span>
          <input
            className="rococo-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={sending ? '他在想……' : session.ended ? '今夜话题已收，请起身告辞…' : `趁烛火未尽，与${charName}搭句话……`}
            disabled={sending || session.ended}
            style={{ flex: 1, padding: '6px 10px' }}
          />
          <KButton type="submit" variant="short-pink" minWidthPx={90} heightPx={34} disabled={sending || session.ended || !input.trim()}>
            说出口
          </KButton>
          <KButton type="button" variant="short-cream" minWidthPx={90} heightPx={34} disabled={summarizing} onClick={handleLeave}>
            {summarizing ? '收拾中...' : '告辞'}
          </KButton>
        </form>
      </KInputbar>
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
        paddingOverride="14% 12% 12% 12%"
        contentClassName="flex flex-col items-center justify-between text-center"
      >
        <div>
          <div style={{ fontSize: 17, fontWeight: 700, color: '#8E4A57' }}>此刻在{locationName}</div>
          <div style={{ fontSize: 12.5, color: '#6E5446', marginTop: 4 }}>择一人靠近搭话（今日已聊者仅能旁观）：</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%', margin: '10px 0' }}>
          {options.map((cid) => {
            const c = config.portraits.characters[cid];
            const done = talkedToday.includes(cid);
            return (
              <KButton
                key={cid}
                variant={done ? 'long-cream' : 'long-pink'}
                heightPx={36}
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
