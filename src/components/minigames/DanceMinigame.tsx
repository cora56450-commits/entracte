import React, { useEffect, useState } from 'react';
import { GameConfig, MinigameRuntimeResult } from '../../types/game';
import { KButton, KHeader } from '../ui/RococoPrimitives';
import { MinigameResultModal } from './MinigameResultModal';

interface DanceMinigameProps {
  /** clap the day script will add for this grade (shown on the result card) */
  clapForGrade?: (grade: string) => number | undefined;
  level: number;
  mode?: string;
  hasNaturalDance: boolean;
  lowStamina: boolean;
  chainProgress?: string;
  config: GameConfig;
  onTriggerFlag?: (flagName: string) => void;
  onComplete: (result: MinigameRuntimeResult) => void;
}

const TOTAL_TILES = 12; // 4 columns x 3 rows parquet floor

const GUY_QUOTES: Record<'S' | 'A' | 'B' | 'C', string> = {
  // 第六拍 only exists in the day-5 solo; its S line is chosen separately below.
  S: '踩得稳。马塞兰没抬头，可他的手杖停了半拍。',
  A: '转身利落，就是袖口掀得有点急。第一排看得很清。',
  B: '节拍勉强够得着，记号踩实一点，别总顾着躲前面那人的裙撑。',
  C: '全团的粉笔记号都被你扫花了一半。下回先听拍子，再迈脚。',
};

export const DanceMinigame: React.FC<DanceMinigameProps> = ({
  clapForGrade,
  level,
  mode,
  hasNaturalDance,
  lowStamina,
  chainProgress,
  config,
  onTriggerFlag,
  onComplete,
}) => {
  const cfg = config.minigames.dance;
  const maxMistakes =
    (level >= 2 ? cfg.level2Faults : cfg.level1Faults) + (hasNaturalDance ? cfg.naturalDanceExtraFault : 0);
  const seqLength = level >= 2 || mode === 'solo' ? 5 : 4;

  const [phase, setPhase] = useState<'ready' | 'demo' | 'input' | 'sixth_beat'>('ready');
  const [sequence, setSequence] = useState<number[]>([]);
  const [activeTile, setActiveTile] = useState<number | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [lastWrongTile, setLastWrongTile] = useState<number | null>(null);
  const [sixthTile, setSixthTile] = useState<number>(7);
  const [sixthHit, setSixthHit] = useState(false);
  const [hintMsg, setHintMsg] = useState(`马塞兰举起乌木手杖，准备敲${'零一二三四五六七八九十'[seqLength] || seqLength}拍。`);
  const [pendingResult, setPendingResult] = useState<MinigameRuntimeResult | null>(null);

  const startDance = () => {
    const seq: number[] = [];
    for (let i = 0; i < seqLength; i++) {
      seq.push(Math.floor(Math.random() * TOTAL_TILES));
    }
    setSequence(seq);
    setStepIndex(0);
    setMistakes(0);
    setLastWrongTile(null);
    setSixthHit(false);
    setHintMsg('盯紧木台板上的粉笔圈与鞋印亮起顺序……');
    setPhase('demo');
  };

  useEffect(() => {
    if (phase !== 'demo' || sequence.length === 0) return;
    const stepMs = lowStamina ? 480 : 580;
    let idx = 0;
    const timers: number[] = [];

    const runStep = () => {
      if (idx >= sequence.length) {
        setActiveTile(null);
        setPhase('input');
        setHintMsg('轮到你了！依序踩亮对应的 4×3 台板格子（点按格子）。');
        return;
      }
      setActiveTile(sequence[idx]);
      timers.push(window.setTimeout(() => setActiveTile(null), Math.round(stepMs * 0.72)));
      idx += 1;
      timers.push(window.setTimeout(runStep, stepMs));
    };

    timers.push(window.setTimeout(runStep, 360));
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [phase, sequence, lowStamina]);

  const finishDance = (finalMistakes: number, caughtSixth: boolean) => {
    const accuracy = Math.max(0, 1 - finalMistakes / Math.max(1, seqLength));
    const percent = Math.min(100, Math.round(accuracy * 100));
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
      misses: finalMistakes,
      statsText: `失误 ${finalMistakes} 次（上限 ${maxMistakes} 次）${caughtSixth ? ' · 接住居伊第六拍' : ''}`,
    });
  };

  const handleTilePress = (tileIdx: number) => {
    if (phase === 'sixth_beat') {
      if (tileIdx === sixthTile) {
        setSixthHit(true);
        onTriggerFlag?.('guy_sixth_beat');
        finishDance(mistakes, true);
      } else {
        finishDance(mistakes, false);
      }
      return;
    }

    if (phase !== 'input') return;
    const expected = sequence[stepIndex];
    if (tileIdx === expected) {
      setActiveTile(tileIdx);
      window.setTimeout(() => setActiveTile(null), 200);
      const nextStep = stepIndex + 1;
      if (nextStep >= sequence.length) {
        if (mode === 'solo') {
          const special = (tileIdx + 3) % TOTAL_TILES;
          setSixthTile(special);
          setPhase('sixth_beat');
          setHintMsg('没有琴声了——听见他靴跟轻点一下：在「第六拍」踩进那枚淡淡粉圈！');
          return;
        }
        finishDance(mistakes, false);
      } else {
        setStepIndex(nextStep);
      }
    } else {
      setLastWrongTile(tileIdx);
      window.setTimeout(() => setLastWrongTile(null), 350);
      const nextMistakes = mistakes + 1;
      setMistakes(nextMistakes);
      if (nextMistakes > maxMistakes) {
        finishDance(nextMistakes, false);
      } else {
        setHintMsg(`踩偏了一步！容错还剩 ${maxMistakes - nextMistakes} 次，继续踩当前第 ${stepIndex + 1} 拍。`);
      }
    }
  };

  useEffect(() => {
    if (phase === 'sixth_beat' && !sixthHit) {
      const id = window.setTimeout(() => finishDance(mistakes, false), 3200);
      return () => window.clearTimeout(id);
    }
  }, [phase, sixthHit]);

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
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <KHeader>
          <img src="./assets/ui/titles/tt_wubu.png" alt="舞步" style={{ height: 24, objectFit: 'contain' }} />
          <span style={{ marginLeft: 10, fontSize: 15.5, fontWeight: 700 }}>
            · {mode === 'solo' ? '夕阳第六拍' : '台步对拍'} {chainProgress ? `(${chainProgress})` : ''}
          </span>
        </KHeader>
      </div>

      {/* 3-Column Stage View: Marcelin Left + 4x3 Parquet Floor Center + Guy Right */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: 'grid',
          gridTemplateColumns: 'minmax(120px, 180px) minmax(0, 1fr) minmax(140px, 210px)',
          // one row that fills the stage; without it the side images size the row by their natural height
          gridTemplateRows: 'minmax(0, 1fr)',
          gap: 12,
          alignItems: 'center',
          margin: '6px 0',
        }}
      >
        {/* Left: Marcelin Silhouette + Cane/Medal */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', minHeight: 0, justifyContent: 'flex-end' }}>
          <img
            src="./assets/silhouettes/silhouette_marcelin.png"
            alt="马塞兰"
            style={{ height: '62%', minHeight: 0, maxWidth: '100%', width: 'auto', objectFit: 'contain', filter: 'drop-shadow(0 6px 14px rgba(0,0,0,0.6))' }}
          />
          <img
            src={hasNaturalDance ? './assets/ui/parts/mg_cane_medal.png' : './assets/ui/parts/mg_cane.png'}
            alt="手杖"
            style={{ width: 64, height: 'auto', marginTop: 4 }}
          />
        </div>

        {/* Center: 4x3 Wood Floor Grid (mg_stage_floor_panel) */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 0, height: '100%' }}>
          <div
            style={{
              background: 'rgba(247,238,223,0.92)',
              border: '1px solid #C9A35E',
              borderRadius: 999,
              padding: '4px 14px',
              fontSize: 12.5,
              fontWeight: 600,
            }}
          >
            {hintMsg}
          </div>

          <div
            style={{
              position: 'relative',
              width: 'min(480px, 100%)',
              maxHeight: 'calc(100% - 96px)',
              aspectRatio: '4 / 3',
              backgroundImage: 'url("./assets/ui/parts/mg_stage_floor_panel.png")',
              backgroundSize: '100% 100%',
              borderRadius: 10,
              border: '2px solid #A8803F',
              padding: 12,
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gridTemplateRows: 'repeat(3, 1fr)',
              gap: 8,
            }}
          >
            {Array.from({ length: TOTAL_TILES }, (_, i) => {
              const isLit = activeTile === i || (phase === 'sixth_beat' && sixthTile === i);
              const isWrong = lastWrongTile === i;
              const isSixth = phase === 'sixth_beat' && sixthTile === i;

              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleTilePress(i)}
                  disabled={phase === 'ready' || phase === 'demo'}
                  style={{
                    position: 'relative',
                    borderRadius: 8,
                    border: isLit ? '2px solid #F7EEDF' : '1px dashed rgba(247,238,223,0.35)',
                    background: isSixth
                      ? 'rgba(231, 185, 180, 0.45)'
                      : isLit
                      ? 'rgba(201, 163, 94, 0.5)'
                      : 'rgba(24, 14, 16, 0.25)',
                    cursor: phase === 'input' || phase === 'sixth_beat' ? 'pointer' : 'default',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {isWrong ? (
                    <img src="./assets/ui/parts/mg_chalk_x.png" alt="误踩" style={{ width: '62%', height: '62%', objectFit: 'contain' }} />
                  ) : isLit ? (
                    <img
                      src={i % 2 === 0 ? './assets/ui/parts/mg_chalk_circle.png' : './assets/ui/parts/mg_chalk_footprint.png'}
                      alt="踩点"
                      style={{
                        width: '68%',
                        height: '68%',
                        objectFit: 'contain',
                        transform: i % 3 === 1 ? 'rotate(-14deg)' : 'rotate(12deg)',
                      }}
                    />
                  ) : (
                    <span style={{ fontSize: 11, color: 'rgba(247,238,223,0.45)' }}>{i + 1}</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* 5 Footlights Strip (mg_footlights_row) */}
          <div style={{ position: 'relative', width: 'min(420px, 90%)', height: 34, display: 'flex', alignItems: 'center', justifyContent: 'space-around' }}>
            <img
              src="./assets/ui/parts/mg_footlights_row.png"
              alt="脚灯"
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain', opacity: 0.9 }}
            />
            {[0, 1, 2, 3, 4].map((beat) => (
              <span
                key={beat}
                style={{
                  position: 'relative',
                  zIndex: 2,
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  background: beat <= stepIndex && phase !== 'ready' ? '#ffe099' : 'rgba(74,50,38,0.45)',
                  boxShadow: beat <= stepIndex && phase !== 'ready' ? '0 0 10px #ffd166' : 'none',
                }}
              />
            ))}
          </div>

          {phase === 'ready' && (
            <KButton variant="long-pink" onClick={startDance}>
              站上粉笔记号（共 {seqLength} 步 · 失误上限 {maxMistakes}）
            </KButton>
          )}
        </div>

        {/* Right: Guy Portrait */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', minHeight: 0, justifyContent: 'flex-end' }}>
          <img
            src="./assets/portraits/guy_cut.png"
            alt="居伊"
            style={{ height: '72%', minHeight: 0, maxWidth: '100%', width: 'auto', objectFit: 'contain', filter: 'drop-shadow(0 10px 24px rgba(0,0,0,0.5))' }}
          />
          <div style={{ background: '#F7EEDF', border: '1px solid #C9A35E', borderRadius: 8, padding: '6px 10px', fontSize: 12, textAlign: 'center', marginTop: 4 }}>
            <strong>居伊</strong>：{mode === 'solo' ? '视线正盯着你的左脚' : '靠在侧幕柱边数拍子'}
          </div>
        </div>
      </div>

      {pendingResult && (
        <MinigameResultModal
          title={mode === 'solo' ? '夕阳第六拍' : '台步对拍'}
          result={pendingResult}
          partnerName="居伊"
          partnerQuote={
            pendingResult.statsText?.includes('第六拍')
              ? '第六拍你落得一分不差。——刚才我没出声，是你自己数对的。'
              : mode === 'solo' && pendingResult.grade === 'S'
              ? '第六拍落在靴跟边的时候，马塞兰没抬头，但我记住了。'
              : GUY_QUOTES[pendingResult.grade as 'S' | 'A' | 'B' | 'C'] || GUY_QUOTES.B
          }
          onConfirm={() => onComplete(pendingResult)}
        />
      )}
    </div>
  );
};
