import React from 'react';
import { GameConfig, GameState } from '../types/game';
import { KButton, KTopbar } from './ui/RococoPrimitives';

interface StageChromeProps {
  state: GameState;
  config: GameConfig;
  onOpenPauseMenu: () => void;
  onOpenHandbook: () => void;
}

const SLOT_LABEL: Record<string, string> = {
  morning: '晨',
  afternoon: '午后',
  night: '夜',
};

function stripPunctuationForTag(raw: string): string {
  return raw.replace(/[，。、；：「」『』（）()\s]/g, '');
}

export const StageChrome: React.FC<StageChromeProps> = ({
  state,
  config,
  onOpenPauseMenu,
  onOpenHandbook,
}) => {
  const lowStamina = state.stats.stamina < config.limits.staminaLowThreshold;
  const couplet = state.currentQuoteCouplet;

  return (
    <>
      {/* Top Bar using k_topbar 9-slice matching Board 002_Dialogue */}
      <div
        style={{
          position: 'absolute',
          top: 8,
          left: '1.8%',
          right: '1.8%',
          zIndex: 32,
          pointerEvents: 'auto',
        }}
      >
        <KTopbar slim>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5, fontWeight: 700 }}>
            <span style={{ color: '#4A3226' }}>{state.dayMeta.date}</span>
            <span style={{ color: '#6E5446', fontWeight: 500 }}>{state.dayMeta.weekday}</span>
            <span
              style={{
                padding: '1px 8px',
                borderRadius: 999,
                background: 'rgba(231, 185, 180, 0.55)',
                border: '1px solid rgba(168, 128, 63, 0.55)',
                fontSize: 12,
                color: '#4A3226',
              }}
            >
              {SLOT_LABEL[state.currentSlot] || '幕间'}
            </span>
            <span style={{ fontSize: 12.5, color: '#8E4A57' }}>
              距首演 {Math.max(0, state.dayMeta.countdown)} 日
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 13 }}>
            <span title="掌声" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <img src="./assets/ui/parts/icon_clap.png" alt="掌声" style={{ width: 17, height: 17 }} />
              <strong style={{ color: '#8E4A57' }}>{state.stats.clap}</strong>
            </span>
            <span
              title="体力"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                color: lowStamina ? '#8E4A57' : '#4A3226',
              }}
            >
              <img src="./assets/ui/parts/icon_candle.png" alt="体力" style={{ width: 17, height: 17 }} />
              <strong>{state.stats.stamina}</strong>
              {lowStamina && <span style={{ fontSize: 11 }}>（困）</span>}
            </span>
            <span title="才艺" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <img src="./assets/ui/parts/icon_scroll.png" alt="才艺" style={{ width: 17, height: 17 }} />
              <strong>{state.stats.talent}</strong>
            </span>
            <span title="钱袋路易" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <img src="./assets/ui/parts/icon_purse.png" alt="路易" style={{ width: 17, height: 17 }} />
              <strong>{state.stats.money}</strong>
            </span>

            <KButton
              variant="short-cream"
              minWidthPx={74}
              heightPx={27}
              style={{ fontSize: 12.5, padding: '0 12px', marginLeft: 4 }}
              title="中场休息菜单（快捷键 Esc）"
              onClick={onOpenPauseMenu}
            >
              菜单
            </KButton>
          </div>
        </KTopbar>
      </div>

      {/* Left Hanging Two-Column Vertical Couplet Tag (k_tag2.png, zero punctuation) */}
      {couplet && (
        <div
          className="pointer-events-none"
          style={{
            position: 'absolute',
            top: 62,
            left: '2.2%',
            width: 'clamp(74px, 7.6cqw, 108px)',
            aspectRatio: '125 / 324',
            zIndex: 28,
            filter: 'drop-shadow(0 8px 18px rgba(0,0,0,0.45))',
          }}
        >
          <img
            src="./assets/ui/k/k_tag2.png"
            alt=""
            draggable={false}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' }}
          />
          <div
            style={{
              position: 'absolute',
              left: '10%',
              width: '49%',
              top: '15%',
              height: '70%',
              display: 'flex',
              flexDirection: 'row-reverse',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
              color: '#4A3226',
              fontSize: 'clamp(10px, 1.05cqw, 13px)',
              fontWeight: 600,
              letterSpacing: '0.14em',
              lineHeight: 1.25,
            }}
          >
            <div style={{ writingMode: 'vertical-rl' }}>{stripPunctuationForTag(couplet.top)}</div>
            {couplet.bottom && (
              <div style={{ writingMode: 'vertical-rl', color: '#8E4A57' }}>
                {stripPunctuationForTag(couplet.bottom)}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bottom-left Ornate Rococo Mirror with Player Oval Portrait inside */}
      <button
        type="button"
        onClick={onOpenHandbook}
        title="点击翻开《幕间手册》"
        style={{
          position: 'absolute',
          left: '1.6%',
          bottom: '2.2%',
          width: 'clamp(102px, 12.2cqw, 168px)',
          aspectRatio: '402 / 528',
          zIndex: 34,
          background: 'transparent',
          border: 0,
          padding: 0,
          cursor: 'pointer',
          filter: 'drop-shadow(0 12px 24px rgba(0, 0, 0, 0.55))',
        }}
      >
        <img
          src="./assets/ui/k/mirror_frame_clean.png"
          alt="镜框"
          draggable={false}
          style={{
            position: 'relative',
            zIndex: 1,
            width: '100%',
            height: '100%',
            objectFit: 'contain',
          }}
        />
        <div
          style={{
            position: 'absolute',
            top: '21.5%',
            left: '23.8%',
            width: '52.4%',
            height: '54.5%',
            zIndex: 2,
            borderRadius: '50%',
            overflow: 'hidden',
            background: 'radial-gradient(circle at 50% 35%, rgba(247,238,223,0.92) 0%, rgba(196,208,219,0.85) 100%)',
            boxShadow: 'inset 0 2px 10px rgba(74, 50, 38, 0.45)',
          }}
        >
          <img
            src="./assets/portraits/player_default_cut.png"
            alt={state.profile.firstName}
            draggable={false}
            style={{
              width: '132%',
              height: 'auto',
              transform: 'translate(-12%, -3%)',
              objectFit: 'cover',
              display: 'block',
            }}
          />
        </div>
      </button>
    </>
  );
};
