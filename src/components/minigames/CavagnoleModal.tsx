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
          <div style={{ width: 'min(560px, 100%)', position: 'relative', aspectRatio: '16 / 10' }}>
            <img
              src="./assets/ui/parts/mg_cavagnole_board.png"
              alt="卡瓦尼奥尔牌盘"
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' }}
            />
            <div
              style={{
                position: 'relative',
                zIndex: 2,
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                padding: '0 8%',
              }}
            >
              {SLOTS.map((num) => {
                const selected = pickedNum === num;
                const matched = drawnBall === num;
                return (
                  <button
                    key={num}
                    type="button"
                    disabled={drawnBall !== null}
                    onClick={() => setPickedNum(num)}
                    style={{
                      width: 50,
                      height: 68,
                      borderRadius: 8,
                      border: matched
                        ? '2.5px solid #8E4A57'
                        : selected
                        ? '2.5px solid #C9A35E'
                        : '1px solid rgba(74,50,38,0.4)',
                      background: matched
                        ? 'rgba(231,185,180,0.88)'
                        : selected
                        ? 'rgba(247,238,223,0.95)'
                        : 'rgba(247,238,223,0.68)',
                      cursor: drawnBall === null ? 'pointer' : 'default',
                      fontWeight: 800,
                      fontSize: 16,
                      color: '#4A3226',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: selected ? '0 0 12px rgba(201,163,94,0.7)' : 'none',
                    }}
                  >
                    <span>{num}</span>
                    <span style={{ fontSize: 10, color: '#6E5446', fontWeight: 600 }}>{SLOT_MOTIFS[num]}</span>
                    {selected && (
                      <img src="./assets/ui/parts/mg_counters.png" alt="筹码" style={{ width: 20, height: 20, marginTop: 2 }} />
                    )}
                  </button>
                );
              })}
            </div>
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
            <div style={{ fontSize: 12, fontWeight: 700, color: '#8E4A57' }}>波瓦罗斯姑母耳语</div>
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
          partnerName="姑母波瓦罗斯太太"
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
