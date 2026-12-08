import React, { useState } from 'react';
import { GameConfig, MinigameRuntimeResult } from '../../types/game';
import { KButton, KHeader, KProportionalFrame } from '../ui/RococoPrimitives';
import { MinigameResultModal } from './MinigameResultModal';

interface CavagnoleModalProps {
  money: number;
  betOptions: number[];
  config: GameConfig;
  onComplete: (result: MinigameRuntimeResult) => void;
}

const SLOTS = [1, 2, 3, 4, 5, 6, 7];
const SLOT_MOTIFS: Record<number, string> = {
  1: '玫瑰',
  2: '折扇',
  3: '鸽羽',
  4: '面具',
  5: '舞鞋',
  6: '爱心',
  7: '王冠',
};
/** cell boxes on mg_cavagnole_board.png (526×320), in % : left, top, right, bottom */
const SLOT_RECTS: Record<number, [number, number, number, number]> = {
  1: [8, 16.5, 35, 53.5],
  2: [36.3, 16.5, 64.4, 53.5],
  3: [65.7, 16.5, 92.3, 53.5],
  4: [8, 54.5, 28.6, 90],
  5: [29.6, 54.5, 51.2, 90],
  6: [52.2, 54.5, 72.4, 90],
  7: [73.4, 54.5, 92.3, 90],
};

function renderBallVisual(num: number): React.ReactNode {
  if (num >= 1 && num <= 5) {
    return (
      <img
        src={`./assets/ui/parts/mg_ball_${num}.png`}
        alt={`彩球 ${num}`}
        style={{ width: 52, height: 52, objectFit: 'contain' }}
      />
    );
  }
  return (
    <div
      style={{
        width: 50,
        height: 50,
        borderRadius: '50%',
        background: num === 6 ? 'radial-gradient(circle at 35% 30%, #f7eedf, #b9cbdd)' : 'radial-gradient(circle at 35% 30%, #f7eedf, #e7b9b4)',
        border: '2px solid #C9A35E',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 18,
        fontWeight: 800,
        color: '#4A3226',
        boxShadow: '0 4px 12px rgba(0,0,0,0.35)',
      }}
    >
      {num}
    </div>
  );
}

export const CavagnoleModal: React.FC<CavagnoleModalProps> = ({ money, betOptions, config, onComplete }) => {
  const totalRounds = config.minigames.cavagnole.rounds;
  const multiplier = config.minigames.cavagnole.payoutMultiplier;

  const [roundIdx, setRoundIdx] = useState(0);
  const [curMoney, setCurMoney] = useState(money);
  const [netDelta, setNetDelta] = useState(0);
  const [wins, setWins] = useState(0);
  const [bet, setBet] = useState<number>(Math.min(money, betOptions[0] ?? 1));
  const [pickedNum, setPickedNum] = useState<number>(1);
  const [drawnBall, setDrawnBall] = useState<number | null>(null);
  const [pendingResult, setPendingResult] = useState<MinigameRuntimeResult | null>(null);

  const handleDrawFromBag = () => {
    if (drawnBall !== null) return;
    const effectiveBet = Math.min(curMoney, Math.max(0, bet));
    const ball = 1 + Math.floor(Math.random() * 7);
    const won = ball === pickedNum;
    const roundDelta = won ? effectiveBet * (multiplier - 1) : -effectiveBet;
    setDrawnBall(ball);
    setCurMoney((m) => Math.max(0, m + roundDelta));
    setNetDelta((d) => d + roundDelta);
    if (won) setWins((w) => w + 1);
  };

  const handleNextOrFinish = () => {
    if (roundIdx + 1 >= totalRounds || curMoney <= 0) {
      const grade: 'S' | 'A' | 'B' | 'C' = wins >= 2 ? 'S' : wins === 1 ? 'A' : netDelta >= 0 ? 'B' : 'C';
      setPendingResult({
        grade,
        clap: wins > 0 ? 1 : 0,
        win: wins > 0,
        betWonDelta: netDelta,
        statsText: `牌局 ${roundIdx + 1} 轮战罢 · 押中 ${wins} 轮 · 钱袋净变动 ${netDelta >= 0 ? `+${netDelta}` : netDelta} 路易`,
      });
    } else {
      setDrawnBall(null);
      setBet((b) => Math.min(curMoney, b));
      setRoundIdx((r) => r + 1);
    }
  };

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 66,
        background: 'rgba(18, 10, 12, 0.85)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '12px 3% 16px',
        color: '#4A3226',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <KHeader>
          <img src="./assets/ui/titles/tt_paiju.png" alt="牌局" style={{ height: 24, objectFit: 'contain' }} />
          <span style={{ marginLeft: 10, fontSize: 15.5, fontWeight: 700 }}>
            · 第 {roundIdx + 1}/{totalRounds} 轮
          </span>
        </KHeader>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#F7EEDF', padding: '5px 14px', borderRadius: 999, border: '1px solid #C9A35E', fontSize: 13 }}>
          <img src="./assets/ui/parts/mg_coins.png" alt="金币" style={{ width: 22, height: 22 }} />
          <span>现银：<strong>{curMoney}</strong> 路易（本局净：{netDelta >= 0 ? `+${netDelta}` : netDelta}）</span>
        </div>
      </div>

      {/* Main Split: Top Aunt Hint + Center 7-slot Cavagnole Board + Right Silk Draw Bag */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) minmax(210px, 270px)',
          gridTemplateRows: 'minmax(0, 1fr)',
          gap: 16,
          alignItems: 'center',
          margin: '8px 0',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          {/* 测试记录4 7-4: the board's own cells are the buttons; number in each cell's top-left corner */}
          <div style={{ width: 'min(560px, 100%)', position: 'relative', aspectRatio: '526 / 320' }}>
            <img
              src="./assets/ui/parts/mg_cavagnole_board.png"
              alt="卡瓦尼奥尔牌盘"
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
            />
            {SLOTS.map((num) => {
              const r = SLOT_RECTS[num];
              const selected = pickedNum === num;
              const matched = drawnBall === num;
              return (
                <button
                  key={num}
                  type="button"
                  title={`${num} 号 · ${SLOT_MOTIFS[num]}`}
                  disabled={drawnBall !== null}
                  onClick={() => setPickedNum(num)}
                  style={{
                    position: 'absolute',
                    left: `${r[0]}%`,
                    top: `${r[1]}%`,
                    width: `${r[2] - r[0]}%`,
                    height: `${r[3] - r[1]}%`,
                    borderRadius: 6,
                    border: matched ? '3px solid #8E4A57' : selected ? '3px solid #D46F86' : '1px solid transparent',
                    background: matched ? 'rgba(231,185,180,0.35)' : selected ? 'rgba(244,196,205,0.22)' : 'transparent',
                    boxShadow: selected ? '0 0 12px rgba(231,154,168,0.8)' : 'none',
                    cursor: drawnBall === null ? 'pointer' : 'default',
                    padding: 0,
                  }}
                >
                  <span
                    style={{
                      position: 'absolute',
                      left: 5,
                      top: 4,
                      minWidth: 20,
                      height: 20,
                      borderRadius: 999,
                      background: selected ? '#F2B8C4' : 'rgba(247,238,223,0.92)',
                      border: '1px solid #C9A35E',
                      color: '#4A3226',
                      fontSize: 12.5,
                      fontWeight: 800,
                      lineHeight: '18px',
                      textAlign: 'center',
                    }}
                  >
                    {num}
                  </span>
                  {selected && (
                    <img
                      src="./assets/ui/parts/mg_counters.png"
                      alt="筹码"
                      style={{ position: 'absolute', right: 5, bottom: 4, width: 22, height: 22 }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            <span style={{ color: '#F7EEDF', fontSize: 13 }}>押注：</span>
            {betOptions.map((amt) => (
              <KButton
                key={amt}
                variant={bet === amt ? 'short-pink' : 'short-cream'}
                minWidthPx={74}
                heightPx={30}
                disabled={drawnBall !== null || curMoney < amt}
                onClick={() => setBet(amt)}
              >
                {amt} 路易
              </KButton>
            ))}
          </div>
        </div>

        {/* Right: Aunt tip letter2 + Silk Draw Bag */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
          <KProportionalFrame
            kind="letter2"
            style={{ width: '100%' }}
            paddingOverride="12% 11% 10% 11%"
            contentClassName="text-center flex flex-col justify-center"
          >
            <div style={{ fontSize: 12, fontWeight: 700, color: '#8E4A57' }}>布瓦罗兹夫人耳语</div>
            <div style={{ fontSize: 12.5, lineHeight: 1.5, marginTop: 4 }}>
              押中一格赔 <strong>{multiplier} 倍</strong>！手气不好就趁早收手，别把戏服钱全送给夫人。
            </div>
          </KProportionalFrame>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
            {drawnBall !== null ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                {renderBallVisual(drawnBall)}
                <div style={{ color: '#F7EEDF', fontSize: 13, fontWeight: 700 }}>
                  {drawnBall === pickedNum ? `摸出 ${drawnBall} 号——押中了！` : `摸出 ${drawnBall} 号（你押了 ${pickedNum}）`}
                </div>
                <KButton variant="short-pink" onClick={handleNextOrFinish}>
                  {roundIdx + 1 >= totalRounds || curMoney <= 0 ? '起身结算钱袋' : '下一轮抽球'}
                </KButton>
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <img
                  src="./assets/ui/parts/mg_bag.png"
                  alt="摸彩袋"
                  onClick={curMoney > 0 ? handleDrawFromBag : undefined}
                  style={{ width: 92, height: 92, objectFit: 'contain', cursor: curMoney > 0 ? 'pointer' : 'not-allowed' }}
                />
                <KButton variant="short-pink" type="button" disabled={curMoney <= 0} onClick={handleDrawFromBag}>
                  伸手摸彩球
                </KButton>
              </div>
            )}
          </div>
        </div>
      </div>

      {pendingResult && (
        <MinigameResultModal
          title="牌局结算"
          result={pendingResult}
          partnerName="布瓦罗兹夫人（姑母）"
          partnerQuote={
            netDelta > 0
              ? '手气不错，快把金币捂紧了放进内袋！'
              : '就当买个座儿看夫人笑两声，下回记着少押一格。'
          }
          onConfirm={() => onComplete(pendingResult)}
        />
      )}
    </div>
  );
};
