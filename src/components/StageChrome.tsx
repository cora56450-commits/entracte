import React from 'react';
import { GameConfig, GameState } from '../types/game';
import { KButton } from './ui/RococoPrimitives';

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

/** 1749-11-27 → 11月27日 */
function formatDate(iso: string): string {
  const m = iso.match(/^\d{4}-(\d{1,2})-(\d{1,2})$/);
  return m ? `${Number(m[1])}月${Number(m[2])}日` : iso;
}

/** k_header at 44px: the 140px shell ends of the 851×107 asset scale to ~58px; text keeps ≥12px from them */
const plaqueStyle: React.CSSProperties = {
  height: 44,
  boxSizing: 'border-box',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 10,
  padding: '1px 12px 0',
  borderStyle: 'solid',
  borderColor: 'transparent',
  borderWidth: '0 58px',
  borderImageSource: 'url("./assets/ui/k/k_header.png")',
  borderImageSlice: '0 140 0 140 fill',
  borderImageWidth: '0 58px',
  borderImageRepeat: 'stretch',
  color: '#4A3226',
  fontSize: 14,
  fontWeight: 600,
  whiteSpace: 'nowrap',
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
      {/* Top bar split in two (Cora 12/07, 测试记录5 任务11-3): a k_header shell plaque with the date on the
          left plus a countdown capsule, the four stats on a second plaque on the right, and 「菜单」 alone at
          the far right. Plaques 44px high, 9-slice keeps 140px of each shell end. */}
      <div
        style={{
          position: 'absolute',
          top: 8,
          left: '1.8%',
          right: '1.8%',
          zIndex: 32,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          pointerEvents: 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, pointerEvents: 'auto' }}>
          <div style={plaqueStyle}>
            <span>{formatDate(state.dayMeta.date)}</span>
            <span>星期{state.dayMeta.weekday}</span>
            <span style={{ color: '#8E4A57' }}>{SLOT_LABEL[state.currentSlot] || '幕间'}</span>
          </div>
          <div
            style={{
              padding: '3px 12px',
              borderRadius: 999,
              background: '#F7EEDF',
              border: '1.5px solid #C9A35E',
              color: '#8E4A57',
              fontSize: 13,
              fontWeight: 700,
              whiteSpace: 'nowrap',
            }}
          >
            距首演 {Math.max(0, state.dayMeta.countdown)} 日
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, pointerEvents: 'auto' }}>
          <div style={{ ...plaqueStyle, gap: 14 }}>
            {[
              { key: 'clap', label: '掌声', icon: 'icon_clap', value: state.stats.clap },
              { key: 'stamina', label: '体力', icon: 'icon_candle', value: state.stats.stamina },
              { key: 'talent', label: '才艺', icon: 'icon_scroll', value: state.stats.talent },
              { key: 'money', label: '路易', icon: 'icon_purse', value: state.stats.money },
            ].map((st) => (
              <span
                key={st.key}
                title={st.key === 'money' ? '钱袋（金路易）' : st.label}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}
              >
                <img src={`./assets/ui/parts/${st.icon}.png`} alt="" style={{ width: 20, height: 20, objectFit: 'contain' }} />
                <span style={{ fontWeight: 500 }}>{st.label}</span>
                <strong style={{ color: '#4A3226' }}>{st.value}</strong>
                {st.key === 'stamina' && lowStamina && <span style={{ fontSize: 11, color: '#8E4A57' }}>（困）</span>}
              </span>
            ))}
          </div>
          <KButton
            variant="short-cream"
            minWidthPx={64}
            heightPx={32}
            style={{ fontSize: 13.5, padding: '0 12px' }}
            title="中场休息菜单（快捷键 Esc）"
            onClick={onOpenPauseMenu}
          >
            菜单
          </KButton>
        </div>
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
          // Cora 12/07 (任务11-1): one size up, same left edge and bottom
          width: 'clamp(128px, 15.3cqw, 196px)',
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
              // 画板 2: only head to chest shows in the mirror
              width: '222%',
              height: 'auto',
              transform: 'translate(-29%, -2%)',
              objectFit: 'cover',
              display: 'block',
            }}
          />
        </div>
      </button>
    </>
  );
};
