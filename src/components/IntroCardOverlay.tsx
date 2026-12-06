import React, { useEffect } from 'react';
import { GameConfig, IntroCardData } from '../types/game';
import { KProportionalFrame } from './ui/RococoPrimitives';

interface IntroCardOverlayProps {
  card: IntroCardData;
  config: GameConfig;
  onDismiss: () => void;
}

/**
 * Character debut card matching layout board 007_IntroCard.png:
 * - Spotlight behind character full-body cutout
 * - Curved ribbon sash with SVG textPath
 * - Playbill plaque on the right fading in 3 blocks sequentially (< 2.5s), click anywhere to continue
 */
export const IntroCardOverlay: React.FC<IntroCardOverlayProps> = ({ card, config, onDismiss }) => {
  const portraitSrc = config.portraits.characters[card.id]?.src || './assets/portraits/player_default_cut.png';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        onDismiss();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onDismiss]);

  return (
    <div
      onClick={onDismiss}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 66,
        background: 'rgba(18, 11, 13, 0.72)',
        backdropFilter: 'blur(5px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 6%',
        cursor: 'pointer',
      }}
    >
      {/* Left: Spotlight + Full Portrait + Curved Ribbon Sash */}
      <div
        style={{
          position: 'relative',
          width: '44%',
          height: '100%',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
        }}
      >
        {/* Warm golden spotlight behind character */}
        <div
          className="pointer-events-none"
          style={{
            position: 'absolute',
            inset: '-10% -20%',
            background:
              'radial-gradient(ellipse 56% 72% at 50% 44%, rgba(247, 232, 198, 0.36) 0%, rgba(201, 163, 94, 0.12) 48%, rgba(0, 0, 0, 0) 76%)',
          }}
        />

        <img
          src={portraitSrc}
          alt={card.name}
          draggable={false}
          className="intro-seq-item"
          style={{
            position: 'relative',
            zIndex: 2,
            height: '86%',
            width: 'auto',
            objectFit: 'contain',
            filter: 'drop-shadow(0 14px 32px rgba(0, 0, 0, 0.6))',
          }}
        />

        {/* Curved ribbon + curved SVG textPath */}
        <div
          className="intro-seq-item"
          style={{
            position: 'absolute',
            bottom: '13%',
            left: '50%',
            transform: 'translateX(-50%)',
            width: 'clamp(250px, 29cqw, 370px)',
            aspectRatio: '807 / 312',
            zIndex: 4,
            filter: 'drop-shadow(0 8px 18px rgba(0, 0, 0, 0.45))',
          }}
        >
          <img
            src="./assets/ui/parts/ribbon.png"
            alt=""
            draggable={false}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' }}
          />
          <svg
            viewBox="0 0 807 312"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible' }}
          >
            <defs>
              <path id="intro-ribbon-main" d="M 148,76 Q 403,144 659,76" fill="none" />
              <path id="intro-ribbon-sub" d="M 162,110 Q 403,174 645,110" fill="none" />
            </defs>
            <text
              fill="#4A3226"
              fontSize="36"
              fontWeight="700"
              letterSpacing="4"
              fontFamily="'Noto Serif SC', 'Songti SC', serif"
            >
              <textPath href="#intro-ribbon-main" startOffset="50%" textAnchor="middle">
                {card.name}
              </textPath>
            </text>
            <text
              fill="#8E4A57"
              fontSize="19"
              fontStyle="italic"
              fontFamily="'Cormorant Garamond', 'Noto Serif SC', serif"
            >
              <textPath href="#intro-ribbon-sub" startOffset="50%" textAnchor="middle">
                {card.name_fr}
              </textPath>
            </text>
          </svg>
        </div>
      </div>

      {/* Right: Sequential Playbill Information Card */}
      <div style={{ width: 'min(43%, 440px)', zIndex: 5 }}>
        <KProportionalFrame
          kind="playbill2"
          style={{ width: '100%' }}
          paddingOverride="14% 13% 12% 13%"
          contentClassName="flex flex-col justify-between"
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'clamp(8px, 1.4vh, 14px)' }}>
            <div
              className="intro-seq-item"
              style={{
                animationDelay: '180ms',
                paddingBottom: 6,
                borderBottom: '1px dashed rgba(168,128,63,0.45)',
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 700, color: '#8E4A57', letterSpacing: '0.1em' }}>饰 · 剧团身份</div>
              <div style={{ fontSize: 'clamp(14px, 1.45cqw, 17px)', fontWeight: 700, color: '#4A3226', marginTop: 2 }}>
                {card.role}
              </div>
            </div>

            <div className="intro-seq-item" style={{ animationDelay: '700ms' }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#8E4A57', letterSpacing: '0.1em' }}>其人 · 底细风声</div>
              <div style={{ fontSize: 'clamp(13px, 1.28cqw, 15px)', lineHeight: 1.55, color: '#4A3226', marginTop: 2 }}>
                {card.who}
              </div>
            </div>

            <div
              className="intro-seq-item"
              style={{
                animationDelay: '1280ms',
                background: 'rgba(231, 185, 180, 0.25)',
                borderLeft: '3px solid #C9A35E',
                padding: '7px 10px',
                borderRadius: 4,
              }}
            >
              <div style={{ fontSize: 11.5, fontWeight: 700, color: '#6E5446' }}>{card.quote_by}说：</div>
              <div style={{ fontSize: 'clamp(12.5px, 1.2cqw, 14.5px)', fontStyle: 'italic', color: '#4A3226', lineHeight: 1.5, marginTop: 2 }}>
                「{card.quote}」
              </div>
            </div>
          </div>

          <div
            className="intro-seq-item"
            style={{
              animationDelay: '1800ms',
              textAlign: 'center',
              fontSize: 11.5,
              color: '#8E4A57',
              marginTop: 6,
            }}
          >
            已收录《幕间手册》 · 点击任意处继续
          </div>
        </KProportionalFrame>
      </div>
    </div>
  );
};
