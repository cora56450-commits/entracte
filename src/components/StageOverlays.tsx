import React from 'react';
import { FAN_GESTURES } from '../engine/interpreter';
import { FanGestureName, GameConfig } from '../types/game';
import { KButton, KHeader, KProportionalFrame } from './ui/RococoPrimitives';

export const SceneTitleOverlay: React.FC<{
  top: string;
  bottom: string;
  onDismiss: () => void;
}> = ({ top, bottom, onDismiss }) => (
  <div
    onClick={onDismiss}
    style={{
      position: 'absolute',
      inset: 0,
      zIndex: 45,
      background: 'rgba(20, 12, 14, 0.72)',
      backdropFilter: 'blur(3px)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      cursor: 'pointer',
      padding: 24,
      textAlign: 'center',
    }}
  >
    <div className="modal-animate" style={{ maxWidth: 520 }}>
      <img
        src="./assets/ui/parts/divider.png"
        alt=""
        style={{ width: 'min(340px, 76vw)', marginBottom: 16, opacity: 0.95 }}
      />
      <div
        style={{
          fontSize: 'clamp(22px, 3cqw, 32px)',
          fontWeight: 600,
          letterSpacing: '0.24em',
          color: '#F7EEDF',
          textShadow: '0 3px 14px rgba(0,0,0,0.85)',
          lineHeight: 1.8,
        }}
      >
        <div>{top}</div>
        {bottom && <div>{bottom}</div>}
      </div>
      <img
        src="./assets/ui/parts/divider.png"
        alt=""
        style={{ width: 'min(260px, 60vw)', marginTop: 16, opacity: 0.9 }}
      />
      <div style={{ marginTop: 20, fontSize: 13, color: 'rgba(247, 238, 223, 0.78)', letterSpacing: '0.1em' }}>
        点击任意处入场
      </div>
    </div>
  </div>
);

export const SkipNoteOverlay: React.FC<{
  text: string;
  onDismiss: () => void;
}> = ({ text, onDismiss }) => (
  <div
    onClick={onDismiss}
    style={{
      position: 'absolute',
      inset: 0,
      zIndex: 46,
      background: 'rgba(20, 12, 14, 0.74)',
      backdropFilter: 'blur(3px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 20,
      cursor: 'pointer',
    }}
  >
    <div style={{ width: 'min(540px, 92vw)' }} onClick={(e) => e.stopPropagation()}>
      <KProportionalFrame
        kind="letter2"
        style={{ width: '100%' }}
        paddingOverride="13% 11% 12% 11%"
        contentClassName="flex flex-col items-center justify-center text-center"
      >
        <div style={{ fontSize: 13, fontWeight: 700, color: '#8E4A57', letterSpacing: '0.16em', marginBottom: 8 }}>
          节目单翻页 · 幕间简记
        </div>
        <p style={{ fontSize: 15.5, lineHeight: 1.75, margin: 0, color: '#4A3226' }}>{text}</p>
        <div style={{ marginTop: 16 }}>
          <KButton type="button" variant="short-pink" onClick={onDismiss}>
            翻至今日
          </KButton>
        </div>
      </KProportionalFrame>
    </div>
  </div>
);

export const ShowNoteOverlay: React.FC<{
  lines: string[];
  onDismiss: () => void;
}> = ({ lines, onDismiss }) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      zIndex: 50,
      background: 'rgba(20, 12, 14, 0.65)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 20,
    }}
  >
    {/* 测试记录5 二-5: 9-slice k_letter (same as the map popup) so the card grows with the note instead of
        clipping it to two lines behind a scrollbar */}
    <div
      style={{
        width: 'min(480px, 92vw)',
        maxHeight: '92%',
        boxSizing: 'border-box',
        borderStyle: 'solid',
        borderColor: 'transparent',
        borderWidth: '50px 70px 44px',
        borderImageSource: 'url("./assets/ui/k/k_letter.png")',
        borderImageSlice: '100 120 100 120 fill',
        borderImageWidth: '70px 84px',
        borderImageRepeat: 'stretch',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
      }}
    >
        <img src="./assets/ui/parts/pin_pink.png" alt="" style={{ width: 22, marginBottom: 4 }} />
        <div style={{ minHeight: 0, overflowY: 'auto' }} className="parchment-scroll">
          {lines.map((line, i) => (
            <div
              key={i}
              style={{
                fontSize: i === 0 ? 13 : 16,
                fontWeight: i === 0 ? 700 : 500,
                color: i === 0 ? '#8E4A57' : '#4A3226',
                lineHeight: 1.85,
                letterSpacing: i === 0 ? '0.12em' : '0.03em',
                fontStyle: line.startsWith('（') ? 'italic' : 'normal',
              }}
            >
              {line}
            </div>
          ))}
        </div>
        <div style={{ marginTop: 12 }}>
          <KButton type="button" variant="short-cream" onClick={onDismiss}>
            收好纸条
          </KButton>
        </div>
    </div>
  </div>
);

export const PlaybillOverlay: React.FC<{
  lines: string[];
  onDismiss: () => void;
}> = ({ lines, onDismiss }) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      zIndex: 55,
      background: 'rgba(18, 10, 12, 0.8)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 20,
    }}
  >
    <div style={{ width: 'min(520px, 92vw)' }}>
      <KProportionalFrame
        kind="playbill"
        style={{ width: '100%' }}
        paddingOverride="14% 12% 12% 12%"
        contentClassName="flex flex-col items-center justify-between text-center"
      >
        <img src="./assets/ui/titles/tt_jiemudan.png" alt="节目单" style={{ height: 28, objectFit: 'contain' }} />
        <div className="parchment-scroll" style={{ overflowY: 'auto', margin: '8px 0' }}>
          {lines.map((l, i) => (
            <div
              key={i}
              style={{
                fontSize: i === 0 ? 19 : 15,
                fontWeight: i === 0 ? 700 : 500,
                color: i === 0 ? '#8E4A57' : '#4A3226',
                lineHeight: 1.85,
              }}
            >
              {l}
            </div>
          ))}
        </div>
        <KButton type="button" variant="short-pink" onClick={onDismiss}>
          继续
        </KButton>
      </KProportionalFrame>
    </div>
  </div>
);

export const RumorOverlay: React.FC<{
  backstage: string;
  fan: string;
  onDismiss: () => void;
}> = ({ backstage, fan, onDismiss }) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      zIndex: 52,
      background: 'rgba(20, 12, 14, 0.72)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 16,
    }}
  >
    <div
      className="rococo-lace-overlay modal-animate"
      style={{
        width: 'min(540px, 94vw)',
        borderRadius: 12,
        border: '1.5px solid #A8803F',
        padding: '18px 24px 22px',
        textAlign: 'center',
        color: '#4A3226',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 10 }}>
        <KHeader>
          <span style={{ fontSize: 17, fontWeight: 700, letterSpacing: '0.1em' }}>今夜流言</span>
        </KHeader>
      </div>
      <div style={{ display: 'grid', gap: 10, textAlign: 'left', fontSize: 14.5, lineHeight: 1.65 }}>
        <div
          style={{
            padding: '10px 14px',
            borderRadius: 8,
            background: 'rgba(247, 238, 223, 0.92)',
            border: '1px solid #C9A35E',
          }}
        >
          <strong style={{ color: '#A8803F' }}>【后台风声】</strong>
          {backstage}
        </div>
        <div
          style={{
            padding: '10px 14px',
            borderRadius: 8,
            background: 'rgba(231, 185, 180, 0.28)',
            border: '1px solid #8E4A57',
          }}
        >
          <strong style={{ color: '#8E4A57' }}>【扇底窃语】</strong>
          {fan}
        </div>
      </div>
      <div style={{ marginTop: 18 }}>
        <KButton type="button" variant="long-pink" onClick={onDismiss}>
          吹熄床头蜡烛
        </KButton>
      </div>
    </div>
  </div>
);

export const CornerFanTip: React.FC<{
  charId: string;
  gesture: FanGestureName;
  config: GameConfig;
}> = ({ charId, gesture, config }) => {
  const charName = config.portraits.characters[charId]?.name || charId;
  const fanInfo = FAN_GESTURES.find((f) => f.name === gesture);
  return (
    <div
      className="modal-animate"
      style={{
        position: 'absolute',
        top: 66,
        right: 16,
        zIndex: 42,
        padding: '10px 14px',
        borderRadius: 10,
        border: '1.5px solid #C9A35E',
        background: 'rgba(247, 238, 223, 0.96)',
        boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        maxWidth: 300,
      }}
    >
      {fanInfo && <img src={fanInfo.icon} alt={gesture} style={{ width: 42, height: 42, objectFit: 'contain' }} />}
      <div style={{ fontSize: 12.5, lineHeight: 1.45, color: '#4A3226' }}>
        <div style={{ fontWeight: 700, color: '#8E4A57' }}>
          {charName}打出扇语：{gesture}
        </div>
        <div style={{ color: '#6E5446', marginTop: 2 }}>{fanInfo?.meaning}</div>
      </div>
    </div>
  );
};
