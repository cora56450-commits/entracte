import React, { useEffect, useRef, useState } from 'react';
import { GameConfig, MinigameRuntimeResult } from '../../types/game';
import { KButton, KHeader } from '../ui/RococoPrimitives';
import { MinigameResultModal } from './MinigameResultModal';

interface SingMinigameProps {
  /** clap the day script will add for this grade (shown on the result card) */
  clapForGrade?: (grade: string) => number | undefined;
  level: number;
  mode?: string;
  /** chain id (rehearsal_act1 / premiere_act1): the premiere is not a 「试唱」 */
  chainId?: string;
  difficulty: 'easy' | 'normal';
  hasGoldenVoice: boolean;
  lowStamina: boolean;
  chainProgress?: string;
  config: GameConfig;
  onComplete: (result: MinigameRuntimeResult) => void;
}

interface NoteItem {
  id: number;
  lane: 0 | 1; // 0 = high (pink, F/Up), 1 = mid (blue, J/Down)
  targetTimeMs: number;
  holdMs: number;
  judged?: 'perfect' | 'good' | 'miss';
}

const OCTAVE_QUOTES: Record<'S' | 'A' | 'B' | 'C', string> = {
  S: '算得上没把气漏在换气口。下回别偷看琴凳。',
  A: '稳住了。只是第三小节尾音多震了半拍。',
  B: '音还找得回来，换气有点急。去后台漱口温水。',
  C: '气全浮在喉咙口。站着再唱十遍音阶。',
};

export const SingMinigame: React.FC<SingMinigameProps> = ({
  clapForGrade,
  level,
  mode,
  chainId,
  difficulty,
  hasGoldenVoice,
  lowStamina,
  chainProgress,
  config,
  onComplete,
}) => {
  const cfg = config.minigames.sing;
  const totalNotes =
    mode === 'scales'
      ? cfg.scalesNotes
      : level === 0
      ? cfg.tutorialNotes
      : level === 1
      ? cfg.level1Notes
      : cfg.level2Notes;

  const [started, setStarted] = useState(false);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [goldenBoostLeft, setGoldenBoostLeft] = useState(0);
  const [goldenUsed, setGoldenUsed] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; kind: 'perfect' | 'good' | 'miss' } | null>(null);
  const [distractWhisper, setDistractWhisper] = useState<string | null>(null);
  const [pendingResult, setPendingResult] = useState<MinigameRuntimeResult | null>(null);

  const notesRef = useRef<NoteItem[]>([]);
  const startTimeRef = useRef<number>(0);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const boostRef = useRef(0);
  const finishedRef = useRef(false);

  const speedPxPerSec = (difficulty === 'easy' ? 195 : 230) + level * 18 + (lowStamina ? 32 : 0);
  const goodWindow = (hasGoldenVoice ? Math.round(cfg.goodMs * cfg.goldenVoiceMultiplier) : cfg.goodMs) - (lowStamina ? 25 : 0);
  const perfectWindow = hasGoldenVoice ? Math.round(cfg.perfectMs * cfg.goldenVoiceMultiplier) : cfg.perfectMs;
  const songTitle =
    mode === 'scales'
      ? '冰廊音阶课'
      : chainId?.startsWith('premiere')
        ? '首演 · 牧羊曲'
        : chainId?.startsWith('rehearsal')
          ? '彩排 · 牧羊曲'
          : '牧羊曲试唱';
  const intervalMs = mode === 'scales' ? 540 : difficulty === 'easy' ? 760 : 640;

  const finishRound = (finalScore: number, totalHits: number) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const maxScore = totalNotes * 2;
    const percent = Math.min(100, Math.round((finalScore / Math.max(1, maxScore)) * 100));
    const t = config.minigames.gradeThresholds;
    const grade: 'S' | 'A' | 'B' | 'C' =
      percent >= t.S ? 'S' : percent >= t.A ? 'A' : percent >= t.B ? 'B' : 'C';
    let clap = config.minigames.clap[grade] ?? 1;
    const scripted = clapForGrade?.(grade);
    if (scripted !== undefined) clap = scripted;
    setPendingResult({
      grade,
      percent,
      clap,
      statsText: `命中 ${totalHits} / ${totalNotes} 个音符 · 完成度 ${percent}%`,
    });
  };

  const startGame = () => {
    const generated: NoteItem[] = Array.from({ length: totalNotes }, (_, idx) => {
      const lane: 0 | 1 = mode === 'scales' ? (idx % 2 === 0 ? 1 : 0) : idx % 3 === 1 ? 0 : idx % 2 === 0 ? 1 : 0;
      const holdMs = idx > 2 && idx % 5 === 4 ? 320 : 0;
      return {
        id: idx,
        lane,
        targetTimeMs: 1350 + idx * intervalMs,
        holdMs,
      };
    });
    notesRef.current = generated;
    scoreRef.current = 0;
    comboRef.current = 0;
    boostRef.current = 0;
    finishedRef.current = false;
    setNotes(generated);
    setScore(0);
    setCombo(0);
    setGoldenBoostLeft(0);
    setGoldenUsed(false);
    setDistractWhisper(null);
    startTimeRef.current = performance.now();
    setStarted(true);
  };

  useEffect(() => {
    if (!started || pendingResult) return;
    let rafId = 0;
    const tick = () => {
      const now = performance.now() - startTimeRef.current;
      setElapsedMs(now);

      let updated = false;
      const list = notesRef.current.map((n) => {
        if (!n.judged && now - n.targetTimeMs > goodWindow) {
          updated = true;
          comboRef.current = 0;
          setCombo(0);
          return { ...n, judged: 'miss' as const };
        }
        return n;
      });

      if (updated) {
        notesRef.current = list;
        setNotes(list);
        setFeedback({ text: '漏拍', kind: 'miss' });
      }

      if (list.every((n) => Boolean(n.judged))) {
        const totalHits = list.filter((n) => n.judged === 'perfect' || n.judged === 'good').length;
        finishRound(scoreRef.current, totalHits);
        return;
      }

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [started, pendingResult, goodWindow]);

  const judgeLane = (lane: 0 | 1) => {
    if (!started || pendingResult) return;
    const now = performance.now() - startTimeRef.current;
    let bestIdx = -1;
    let bestAbs = Infinity;
    notesRef.current.forEach((n, idx) => {
      if (n.judged || n.lane !== lane) return;
      const absDiff = Math.abs(now - n.targetTimeMs);
      if (absDiff <= goodWindow && absDiff < bestAbs) {
        bestAbs = absDiff;
        bestIdx = idx;
      }
    });

    if (bestIdx === -1) return;
    const isPerfect = bestAbs <= perfectWindow || boostRef.current > 0;
    if (boostRef.current > 0) {
      boostRef.current -= 1;
      setGoldenBoostLeft(boostRef.current);
    }

    const next = [...notesRef.current];
    next[bestIdx] = { ...next[bestIdx], judged: isPerfect ? 'perfect' : 'good' };
    notesRef.current = next;
    setNotes(next);

    const nextCombo = comboRef.current + 1;
    comboRef.current = nextCombo;
    setCombo(nextCombo);

    if (nextCombo === 10) {
      setDistractWhisper('包厢里传来轻微的折扇声，你稳住呼吸继续盯紧五线谱。');
    }

    scoreRef.current += isPerfect ? 2 : 1;
    setScore(scoreRef.current);
    setFeedback({ text: isPerfect ? '准!' : '稳', kind: isPerfect ? 'perfect' : 'good' });

    if (next.every((n) => Boolean(n.judged))) {
      const totalHits = next.filter((n) => n.judged === 'perfect' || n.judged === 'good').length;
      finishRound(scoreRef.current, totalHits);
    }
  };

  const activateGoldenVoice = () => {
    if (!hasGoldenVoice || goldenUsed || combo < 8) return;
    setGoldenUsed(true);
    boostRef.current = 3;
    setGoldenBoostLeft(3);
    setFeedback({ text: '金嗓开腔!', kind: 'perfect' });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!started || pendingResult) return;
      const k = e.key.toLowerCase();
      if (k === 'f' || e.key === 'ArrowUp') {
        e.preventDefault();
        judgeLane(0);
      } else if (k === 'j' || e.key === 'ArrowDown') {
        e.preventDefault();
        judgeLane(1);
      } else if (e.key === ' ') {
        e.preventDefault();
        activateGoldenVoice();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 66,
        background: 'rgba(18, 10, 12, 0.84)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '12px 3% 16px',
        color: '#4A3226',
      }}
    >
      {/* Top Audience Strip & Title */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
        <img
          src="./assets/ui/parts/mg_audience_strip_back.png"
          alt=""
          draggable={false}
          style={{ width: 'min(760px, 90%)', height: 42, objectFit: 'cover', borderRadius: 6, opacity: 0.9 }}
        />
        <KHeader>
          <img src="./assets/ui/titles/tt_changduan.png" alt="唱段" style={{ height: 24, objectFit: 'contain' }} />
          <span style={{ marginLeft: 10, fontSize: 15.5, fontWeight: 700 }}>
            · {songTitle} {chainProgress ? `(${chainProgress})` : ''}
          </span>
        </KHeader>
        {distractWhisper && (
          <div style={{ fontSize: 12, color: '#E7B9B4', background: 'rgba(24,14,16,0.85)', padding: '3px 12px', borderRadius: 999 }}>
            {distractWhisper}
          </div>
        )}
      </div>

      {/* Center Split: Staff Bar on Left + Octave Waist-up Portrait on Right */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) minmax(170px, 240px)',
          gridTemplateRows: 'minmax(0, 1fr)',
          gap: 16,
          alignItems: 'center',
          margin: '8px 0',
        }}
      >
        <div
          style={{
            position: 'relative',
            background: 'rgba(247, 238, 223, 0.96)',
            border: '2px solid #C9A35E',
            borderRadius: 12,
            padding: '16px 20px',
            boxShadow: '0 16px 42px rgba(0,0,0,0.45)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 8 }}>
            <span>连中：<strong>{combo}</strong> · 得分：{score}/{totalNotes * 2}</span>
            <span>
              {hasGoldenVoice
                ? goldenBoostLeft > 0
                  ? `金嗓子生效中（余${goldenBoostLeft}）`
                  : combo >= 8 && !goldenUsed
                  ? '按 Space 亮出金嗓子！'
                  : '天赋：金嗓子（8连解锁）'
                : '按 F/↑（高） · J/↓（中）或点按轨线'}
            </span>
          </div>

          {!started ? (
            <div style={{ textAlign: 'center', padding: '26px 12px' }}>
              <p style={{ fontSize: 14, color: '#6E5446', marginBottom: 14 }}>
                {mode === 'scales'
                  ? '结冰的走廊里，奥克塔夫的大键琴声准得像一把尺。盯住粉蓝音符穿过左端贝壳圈的一瞬。'
                  : '奥克塔夫按响前奏：上轨粉音（F/↑）下轨蓝音（J/↓），音符落到线上时按下。'}
              </p>
              <KButton variant="long-pink" onClick={startGame}>
                开口试唱（共 {totalNotes} 音）
              </KButton>
            </div>
          ) : (
            <div
              style={{
                position: 'relative',
                width: '100%',
                height: 156,
                backgroundImage: 'url("./assets/ui/parts/mg_staff_bar.png")',
                backgroundSize: '100% 100%',
                borderRadius: 8,
                overflow: 'hidden',
              }}
            >
              {/* Left Hit Shell Target Column at 14% */}
              <div
                style={{
                  position: 'absolute',
                  left: '14%',
                  top: 0,
                  bottom: 0,
                  width: 4,
                  background: 'rgba(201,163,94,0.65)',
                }}
              />

              {/* Feedback burst over hit zone */}
              {feedback && (
                <div
                  style={{
                    position: 'absolute',
                    left: '9%',
                    top: '28%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    zIndex: 8,
                    pointerEvents: 'none',
                  }}
                >
                  <img
                    src={
                      feedback.kind === 'perfect'
                        ? './assets/ui/parts/mg_sparkle_perfect.png'
                        : feedback.kind === 'good'
                        ? './assets/ui/parts/mg_glow_hit.png'
                        : './assets/ui/parts/mg_puff_miss.png'
                    }
                    alt=""
                    style={{ width: 48, height: 48, objectFit: 'contain' }}
                  />
                  <span style={{ fontSize: 13, fontWeight: 800, color: feedback.kind === 'miss' ? '#6E5446' : '#8E4A57' }}>
                    {feedback.text}
                  </span>
                </div>
              )}

              {/* Scrolling Notes */}
              {notes.map((n) => {
                if (n.judged) return null;
                const dt = n.targetTimeMs - elapsedMs;
                const leftPct = 14 + (dt / 1000) * (speedPxPerSec / 6.8);
                if (leftPct < -12 || leftPct > 110) return null;
                const topPct = n.lane === 0 ? 28 : 66;
                return (
                  <div
                    key={n.id}
                    style={{
                      position: 'absolute',
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                      transform: 'translate(-50%, -50%)',
                      display: 'flex',
                      alignItems: 'center',
                      pointerEvents: 'none',
                    }}
                  >
                    {n.holdMs > 0 && (
                      <div
                        style={{
                          width: 44,
                          height: 10,
                          marginLeft: 18,
                          marginRight: -34,
                          borderRadius: 99,
                          background: n.lane === 0 ? 'rgba(231,185,180,0.75)' : 'rgba(185,203,221,0.75)',
                          border: '1px solid #C9A35E',
                        }}
                      />
                    )}
                    <img
                      src={n.lane === 0 ? './assets/ui/parts/mg_note_pink.png' : './assets/ui/parts/mg_note_blue.png'}
                      alt=""
                      style={{ width: 38, height: 38, objectFit: 'contain', position: 'relative', zIndex: 2 }}
                    />
                  </div>
                );
              })}

              {/* Touch/click lane zones */}
              <button
                type="button"
                aria-label="高音线 F"
                onClick={() => judgeLane(0)}
                style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '50%', background: 'transparent', border: 0, cursor: 'pointer' }}
              />
              <button
                type="button"
                aria-label="中音线 J"
                onClick={() => judgeLane(1)}
                style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '50%', background: 'transparent', border: 0, cursor: 'pointer' }}
              />
            </div>
          )}

          {started && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 12 }}>
              <KButton variant="short-pink" minWidthPx={136} heightPx={34} onClick={() => judgeLane(0)}>
                高音线 [F / ↑]
              </KButton>
              <KButton variant="short-cream" minWidthPx={136} heightPx={34} onClick={() => judgeLane(1)}>
                中音线 [J / ↓]
              </KButton>
              {hasGoldenVoice && !goldenUsed && combo >= 8 && (
                <KButton variant="short-pink" minWidthPx={130} heightPx={34} onClick={activateGoldenVoice}>
                  金嗓子 [Space]
                </KButton>
              )}
            </div>
          )}
        </div>

        {/* Right: Octave 80% Waist-up Silhouette/Cutout */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%', minHeight: 0 }}>
          <img
            src="./assets/portraits/octave_cut.png"
            alt="奥克塔夫"
            style={{ height: '72%', minHeight: 0, maxWidth: '100%', width: 'auto', objectFit: 'contain', filter: 'drop-shadow(0 10px 24px rgba(0,0,0,0.5))' }}
          />
          <div style={{ background: '#F7EEDF', border: '1px solid #C9A35E', borderRadius: 8, padding: '6px 10px', fontSize: 12, textAlign: 'center', marginTop: 4 }}>
            <strong>奥克塔夫</strong>：{mode === 'scales' ? '手炉摆在琴凳边' : '指尖压在羽管键琴上'}
          </div>
        </div>
      </div>

      {pendingResult && (
        <MinigameResultModal
          title={songTitle}
          result={pendingResult}
          partnerName="奥克塔夫"
          partnerQuote={
            mode === 'scales' && pendingResult.grade === 'S'
              ? '窗上的霜都震开了半指宽。手炉归你捂一会儿。'
              : OCTAVE_QUOTES[pendingResult.grade as 'S' | 'A' | 'B' | 'C'] || OCTAVE_QUOTES.B
          }
          onConfirm={() => onComplete(pendingResult)}
        />
      )}
    </div>
  );
};
