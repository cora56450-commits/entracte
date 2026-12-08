import React, { useEffect, useState } from 'react';
import { GameConfig, MinigameRuntimeResult } from '../../types/game';
import { KCandleRow, KHeader } from '../ui/RococoPrimitives';
import { MinigameResultModal } from './MinigameResultModal';

interface LinesMinigameProps {
  /** chain id (rehearsal_act1 / premiere_act1) */
  chainId?: string;
  /** clap the day script will add for this grade (shown on the result card) */
  clapForGrade?: (grade: string) => number | undefined;
  level: number;
  mode?: string;
  hasPhotographicMemory: boolean;
  lowStamina: boolean;
  almondCandyCount: number;
  chainProgress?: string;
  paused?: boolean;
  config: GameConfig;
  onUseCandy: () => void;
  onComplete: (result: MinigameRuntimeResult) => void;
}

const SENTENCES: Array<{ chunks: string[]; partnerCue: string }> = [
  { chunks: ['看哪，', '爱神的箭', '落在了', '草地上！'], partnerCue: '牧羊人抬臂指向第三排边缘' },
  { chunks: ['林间的微风', '请替我传信，', '莫教那迷途的', '爱神独自哭泣。'], partnerCue: '奥尔唐丝微侧脸半遮团扇' },
  { chunks: ['若金箭只射中', '一双迷路的翅膀，', '便让牧羊女们', '点亮林间烛火。'], partnerCue: '提词箱里竖起半截铅笔打拍' },
  { chunks: ['长夜将尽而', '牧羊人尚未归栏，', '唯余脚灯把影子', '照进玫瑰丛底。'], partnerCue: '全场在等这一句接戏' },
];

/**
 * 测试记录6 12-7: the full rehearsal (day 8, chain rehearsal_act1) gets three lines of its own instead of
 * repeating day 2. DRAFT — waiting for Cora's OK; flip REHEARSAL_LINES_APPROVED once she signs off.
 */
const REHEARSAL_LINES_APPROVED = false;
const REHEARSAL_SENTENCES: Array<{ chunks: string[]; partnerCue: string }> = [
  { chunks: ['爱神啊，', '请收起', '你的金箭，', '羊群要回家了。'], partnerCue: '马塞兰的手杖敲了两下催场' },
  { chunks: ['月亮升到', '磨坊顶上时，', '请把我的歌', '带给他听。'], partnerCue: '奥克塔夫在琴上留了一拍空' },
  { chunks: ['我不怕狼，', '也不怕夜，', '只怕牧羊人', '忘了归路。'], partnerCue: '吕西安在侧幕里屏住了呼吸' },
];

const PROMPTER_OPTIONS = [
  ['林间的微风请替我传信', '今夜牌桌谁开了金印', '别挡住伯爵先生的鞋带'],
  ['莫教那迷途的爱神独自哭泣', '请再多送一瓶香槟上来', '马塞兰的手杖敲错了第三拍'],
  ['便让牧羊女们点亮林间烛火', '明天再去布景房找油漆匠', '这件绸裙已经穿了第三回'],
  ['唯余脚灯把影子照进玫瑰丛底', '后台墙上的纸条被人揭走了', '姑母说早点回北翼睡下'],
];

const BAPTISTE_QUOTES: Record<'S' | 'A' | 'B' | 'C', string> = {
  S: '我合着本子站在提词箱里，一页都没翻！好姑娘，省了我大半副老嗓子。',
  A: '有一处微微一停，旁人倒以为是你有意拿腔作势，接得体面。',
  B: '幸亏我早把蜡烛挪近半寸，下回千万记牢那几个起头字眼。',
  C: '我在箱子底急得直敲木板……莫慌，先嚼颗杏仁糖润润嗓子。',
};

/** Fisher–Yates; reshuffles while the result still matches the original order (测试记录3 · 三-1). */
export function shuffleAwayFromOriginal<T>(items: T[]): T[] {
  const out = [...items];
  if (out.length < 2) return out;
  for (let tries = 0; tries < 12; tries++) {
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    if (out.some((v, i) => v !== items[i])) return out;
  }
  return [...out.slice(1), out[0]];
}

export const LinesMinigame: React.FC<LinesMinigameProps> = ({
  clapForGrade,
  chainId,
  level,
  mode,
  hasPhotographicMemory,
  lowStamina,
  almondCandyCount,
  chainProgress,
  paused = false,
  config,
  onUseCandy,
  onComplete,
}) => {
  const cfg = config.minigames.lines;
  const isPrompter = mode === 'prompter';
  const totalRounds = isPrompter ? cfg.prompterCount : level === 0 ? cfg.tutorialCount : level === 1 ? cfg.level1Count : cfg.level2Count;
  const memSeconds = hasPhotographicMemory ? cfg.goldenMemorySec : lowStamina ? 2 : cfg.memorizeSec;
  const answerLimit = isPrompter ? cfg.prompterLimitSec : cfg.sentenceLimitSec;

  const [roundIdx, setRoundIdx] = useState(0);
  const [phase, setPhase] = useState<'memorize' | 'answer'>(isPrompter ? 'answer' : 'memorize');
  const [countdown, setCountdown] = useState<number>(isPrompter ? answerLimit : memSeconds);
  const [shuffled, setShuffled] = useState<string[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [cleanRounds, setCleanRounds] = useState(0);
  const [roundClean, setRoundClean] = useState(true);
  const [candyHint, setCandyHint] = useState<string | null>(null);
  const [pendingResult, setPendingResult] = useState<MinigameRuntimeResult | null>(null);

  const useRehearsalSet = REHEARSAL_LINES_APPROVED && chainId === 'rehearsal_act1';
  const curSentence = useRehearsalSet
    ? REHEARSAL_SENTENCES[roundIdx % REHEARSAL_SENTENCES.length]
    : SENTENCES[(level + roundIdx) % SENTENCES.length];

  useEffect(() => {
    setCandyHint(null);
    setRoundClean(true);
    setPicked([]);
    if (isPrompter) {
      const targetChunk = curSentence.chunks[1] || curSentence.chunks[0];
      const pool = PROMPTER_OPTIONS[roundIdx % PROMPTER_OPTIONS.length].filter((s) => !s.includes(targetChunk.slice(0, 4)));
      const opts = shuffleAwayFromOriginal([curSentence.chunks.join(''), pool[0], pool[1]]);
      setShuffled(opts);
      setPhase('answer');
      setCountdown(answerLimit);
    } else {
      setPhase('memorize');
      setCountdown(memSeconds);
      setShuffled(shuffleAwayFromOriginal(curSentence.chunks));
    }
  }, [roundIdx, isPrompter]);

  useEffect(() => {
    if (pendingResult || paused) return;
    const t = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          if (phase === 'memorize') {
            setPhase('answer');
            return answerLimit;
          }
          // Timed out in answer phase -> move next without clean score
          handleAdvanceRound(false);
          return answerLimit;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase, roundIdx, pendingResult, paused]);

  const handleAdvanceRound = (wasClean: boolean) => {
    const nextClean = cleanRounds + (wasClean ? 1 : 0);
    setCleanRounds(nextClean);
    if (roundIdx + 1 >= totalRounds) {
      const percent = Math.round((nextClean / Math.max(1, totalRounds)) * 100);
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
        statsText: `${isPrompter ? '提词应急' : '背词拼句'} ${nextClean}/${totalRounds} 句流畅接上`,
      });
    } else {
      setRoundIdx((r) => r + 1);
    }
  };

  const handlePickChunk = (chunk: string) => {
    if (phase !== 'answer') return;
    if (isPrompter) {
      const ok = chunk === curSentence.chunks.join('');
      handleAdvanceRound(ok && roundClean);
      return;
    }

    const expected = curSentence.chunks[picked.length];
    if (chunk === expected) {
      const nextPicked = [...picked, chunk];
      setPicked(nextPicked);
      setShuffled((s) => {
        const idx = s.indexOf(chunk);
        return [...s.slice(0, idx), ...s.slice(idx + 1)];
      });
      if (nextPicked.length === curSentence.chunks.length) {
        handleAdvanceRound(roundClean);
      }
    } else {
      setRoundClean(false);
      setCandyHint('顺口接错了词序，再试试下一条木牌！');
    }
  };

  const handleCandyPeek = () => {
    if (almondCandyCount <= 0) return;
    onUseCandy();
    setCountdown((c) => c + 3);
    setCandyHint(`巴蒂斯特悄悄抬起书角：下一句是「${curSentence.chunks[picked.length] || curSentence.chunks[0]}」`);
  };

  const slipSprites = ['./assets/ui/parts/mg_slip_short.png', './assets/ui/parts/mg_slip_mid.png', './assets/ui/parts/mg_slip_long.png'];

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
        padding: '12px 3% 14px',
        color: '#4A3226',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <KHeader>
          <img src="./assets/ui/titles/tt_taici.png" alt="台词" style={{ height: 24, objectFit: 'contain' }} />
          <span style={{ marginLeft: 10, fontSize: 15.5, fontWeight: 700 }}>
            · {isPrompter ? '提词箱应急救词' : '翻书拼句'} · 第 {roundIdx + 1}/{totalRounds} 句 {chainProgress ? `(${chainProgress})` : ''}
          </span>
        </KHeader>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 12px', borderRadius: 999, background: '#F7EEDF', border: '1px solid #C9A35E' }}>
          <KCandleRow turnsLeft={Math.min(5, Math.max(0, Math.ceil((countdown / answerLimit) * 5)))} maxTurns={5} size={18} />
          <span style={{ fontSize: 12.5, fontWeight: 700, color: '#8E4A57' }}>余 {countdown} 秒</span>
        </div>
      </div>

      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) minmax(160px, 230px)',
          gridTemplateRows: 'minmax(0, 1fr)',
          gap: 16,
          alignItems: 'center',
          margin: '8px 0',
        }}
      >
        {/* Left: Open Script Book / Wood Slip Tiles */}
        <div
          style={{
            background: 'rgba(247, 238, 223, 0.96)',
            border: '2px solid #C9A35E',
            borderRadius: 12,
            padding: '18px 22px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div style={{ fontSize: 12.5, color: '#6E5446', fontStyle: 'italic' }}>{curSentence.partnerCue}</div>

          {phase === 'memorize' ? (
            // book_open.png is 571×290 with the paper spanning x 39–525: fixed ratio, text kept 24px inside
            // the paper, and chunks never split mid-word (测试记录3 · 三-2).
            <div style={{ position: 'relative', width: 'min(440px, 95%)', aspectRatio: '571 / 290' }}>
              <img src="./assets/ui/parts/book_open.png" alt="剧本" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' }} />
              <div
                style={{
                  position: 'absolute',
                  zIndex: 2,
                  left: 'calc(6.8% + 24px)',
                  right: 'calc(8% + 24px)',
                  top: '14%',
                  bottom: '16%',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignContent: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                  fontWeight: 700,
                  lineHeight: 1.7,
                  fontSize: (() => {
                    const n = curSentence.chunks.join('').length;
                    return n > 30 ? 14 : n > 20 ? 15.5 : 17;
                  })(),
                }}
              >
                {curSentence.chunks.map((c, i) => (
                  <span key={i} style={{ whiteSpace: 'nowrap' }}>{c}</span>
                ))}
              </div>
            </div>
          ) : (
            <>
              {!isPrompter && (
                <div
                  style={{
                    width: '100%',
                    minHeight: 46,
                    padding: '8px 12px',
                    borderRadius: 8,
                    border: '1px dashed #A8803F',
                    background: 'rgba(255,252,246,0.85)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 6,
                    alignItems: 'center',
                  }}
                >
                  {picked.length === 0 ? (
                    <span style={{ fontSize: 12.5, color: '#8C7466' }}>请依序点选下方词牌接出完整一句……</span>
                  ) : (
                    picked.map((p, i) => (
                      <span key={i} style={{ fontSize: 15, fontWeight: 700, color: '#4A3226' }}>{p}</span>
                    ))
                  )}
                </div>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
                {shuffled.map((chunk, idx) => (
                  <button
                    key={`${chunk}-${idx}`}
                    type="button"
                    onClick={() => handlePickChunk(chunk)}
                    style={{
                      position: 'relative',
                      padding: '10px 20px',
                      minWidth: 112,
                      border: 0,
                      background: 'transparent',
                      color: '#4A3226',
                      fontSize: 14,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    <img
                      src={slipSprites[idx % slipSprites.length]}
                      alt=""
                      draggable={false}
                      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'fill' }}
                    />
                    <span style={{ position: 'relative', zIndex: 1 }}>{chunk}</span>
                  </button>
                ))}
              </div>
            </>
          )}

          {candyHint && <div style={{ fontSize: 12.5, color: '#8E4A57', fontWeight: 600 }}>{candyHint}</div>}

          {almondCandyCount > 0 && phase === 'answer' && !isPrompter && (
            <button
              type="button"
              onClick={handleCandyPeek}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '5px 12px',
                borderRadius: 999,
                border: '1px solid #C9A35E',
                background: '#F7EEDF',
                color: '#4A3226',
                fontSize: 12,
                cursor: 'pointer',
              }}
            >
              <img src="./assets/ui/parts/mg_almond_box.png" alt="杏仁糖" style={{ width: 24, height: 24, objectFit: 'contain' }} />
              递颗杏仁糖请巴蒂斯特提个词（余 {almondCandyCount}）
            </button>
          )}
        </div>

        {/* Right: Baptiste + Prompter Box */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%', minHeight: 0 }}>
          <img
            src={isPrompter ? './assets/ui/parts/mg_prompter_box.png' : './assets/portraits/baptiste_cut.png'}
            alt="巴蒂斯特"
            style={{ height: '66%', minHeight: 0, maxWidth: '100%', width: 'auto', objectFit: 'contain' }}
          />
          <div style={{ background: '#F7EEDF', border: '1px solid #C9A35E', borderRadius: 8, padding: '6px 10px', fontSize: 12, textAlign: 'center', marginTop: 4 }}>
            <strong>巴蒂斯特</strong>：{isPrompter ? '半截身子缩在提词木壳里' : '正盯着你的口型默念'}
          </div>
        </div>
      </div>

      {pendingResult && (
        <MinigameResultModal
          title={isPrompter ? '提词箱应急救词' : '翻书拼句'}
          result={pendingResult}
          partnerName="巴蒂斯特"
          partnerQuote={BAPTISTE_QUOTES[pendingResult.grade as 'S' | 'A' | 'B' | 'C'] || BAPTISTE_QUOTES.B}
          onConfirm={() => onComplete(pendingResult)}
        />
      )}
    </div>
  );
};
