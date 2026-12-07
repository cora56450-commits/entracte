import React, { useState } from 'react';
import { GameConfig, PortraitOnStage } from '../types/game';

interface StagePortraitsProps {
  portraits: PortraitOnStage[];
  activeSpeaker?: string;
  config: GameConfig;
  debugAlign: boolean;
}

export const StagePortraits: React.FC<StagePortraitsProps> = ({
  portraits,
  activeSpeaker,
  config,
  debugAlign,
}) => {
  const [showAllNine, setShowAllNine] = useState(false);

  const listToRender: PortraitOnStage[] =
    showAllNine && debugAlign
      ? [
          'guy',
          'lucien',
          'octave',
          'hortense',
          'player',
          'ninon',
          'pompadour',
          'baptiste',
          'aunt_boirose',
        ].map((cid) => ({
          charId: cid,
          mood: '平静',
          position: 'center',
        }))
      : portraits;

  const centerPct = config.portraits.dialogCenterPct ?? 55.7;
  const duoOffset = config.portraits.duoOffsetPct ?? 15.2;

  const getHorizontalLeftPct = (pos: 'left' | 'center' | 'right', idx: number, total: number): number => {
    if (showAllNine && debugAlign) {
      return 10 + idx * 10;
    }
    if (total >= 3) {
      if (pos === 'left') return centerPct - 23;
      if (pos === 'right') return centerPct + 23;
      return centerPct;
    }
    if (pos === 'left') return centerPct - duoOffset;
    if (pos === 'right') return centerPct + duoOffset;
    return centerPct;
  };

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: debugAlign ? 'auto' : 'none',
        overflow: 'hidden',
        zIndex: 15,
      }}
    >
      {debugAlign && (
        <>
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: `${(165 / config.portraits.referenceHeight) * 100}%`,
              borderTop: '2px dashed #ff4f6d',
              zIndex: 60,
              pointerEvents: 'none',
            }}
          >
            <span
              style={{
                background: 'rgba(20,10,12,0.85)',
                color: '#ff96a8',
                fontSize: 11,
                padding: '1px 6px',
                marginLeft: 8,
                borderRadius: 4,
              }}
            >
              基准最高头顶线 y=165px（居伊 185cm）
            </span>
          </div>
          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: `${centerPct}%`,
              borderLeft: '1px dashed rgba(201,163,94,0.75)',
              zIndex: 60,
              pointerEvents: 'none',
            }}
          />
          <div style={{ position: 'absolute', top: 60, right: 14, zIndex: 65 }}>
            <button
              type="button"
              onClick={() => setShowAllNine((v) => !v)}
              style={{
                padding: '5px 11px',
                fontSize: 12,
                borderRadius: 6,
                border: '1px solid #C9A35E',
                background: '#F7EEDF',
                color: '#4A3226',
                cursor: 'pointer',
              }}
            >
              {showAllNine ? '恢复场景立绘' : '全员身高队列核对'}
            </button>
          </div>
        </>
      )}

      {listToRender.map((p, idx) => {
        const charCfg = config.portraits.characters[p.charId];
        if (!charCfg) return null;

        const isFar = p.distance === 'far';
        const effectiveScale = charCfg.scale * (isFar ? 0.78 : 1);
        // 测试记录5 二-2: 「远处」 only shrinks the figure; moving the head down put short
        // characters' faces behind the choices and the dialogue box.
        const effectiveScreenHeadTop = charCfg.screenHeadTop;

        const heightPct = ((charCfg.height * effectiveScale) / config.portraits.referenceHeight) * 100;
        const topPx = effectiveScreenHeadTop - charCfg.headTopInImage * effectiveScale;
        const topPct = (topPx / config.portraits.referenceHeight) * 100;
        const leftPct = getHorizontalLeftPct(p.position, idx, listToRender.length);

        const zIndex = Math.round(charCfg.heightCm) + (isFar ? -50 : 0);

        const isActive =
          !activeSpeaker ||
          activeSpeaker === '旁白' ||
          activeSpeaker === '提示' ||
          activeSpeaker === '？？？' ||
          activeSpeaker.includes(charCfg.name) ||
          charCfg.fullName.includes(activeSpeaker);

        return (
          <div
            key={`${p.charId}-${idx}`}
            style={{
              position: 'absolute',
              left: `${leftPct}%`,
              top: `${topPct}%`,
              height: `${heightPct}%`,
              transform: 'translateX(-50%)',
              zIndex,
              transition: 'left 320ms var(--ease-out), top 280ms var(--ease-out), opacity 220ms ease, filter 220ms ease',
              opacity: isFar ? 0.9 : isActive ? 1 : 0.76,
              filter: charCfg.isSilhouette
                ? 'brightness(0.45) contrast(1.08) drop-shadow(0 8px 22px rgba(0,0,0,0.55))'
                : isActive
                ? 'drop-shadow(0 10px 24px rgba(15, 8, 10, 0.35))'
                : 'brightness(0.84) drop-shadow(0 6px 14px rgba(15, 8, 10, 0.25))',
              pointerEvents: 'none',
            }}
          >
            <img
              src={charCfg.src}
              alt={charCfg.name}
              draggable={false}
              style={{
                height: '100%',
                width: 'auto',
                display: 'block',
                objectFit: 'contain',
              }}
            />

            {debugAlign && (
              <>
                <div
                  style={{
                    position: 'absolute',
                    left: -12,
                    right: -12,
                    top: `${(charCfg.headTopInImage / charCfg.height) * 100}%`,
                    borderTop: '1.5px solid #ffd166',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    top: '4%',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    background: 'rgba(20,10,12,0.82)',
                    color: '#ffefc2',
                    fontSize: 10.5,
                    padding: '1px 6px',
                    borderRadius: 4,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {charCfg.name} {charCfg.heightCm}cm (y={Math.round(effectiveScreenHeadTop)})
                </div>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
};
