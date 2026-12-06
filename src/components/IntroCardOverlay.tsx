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
          // Measured on k_playbill2.png: drape ends ~34% down, side tassels reach 11.2% in.
          // Body starts below the drape and keeps >=12px from tassels (CSS % padding is relative to width).
          paddingOverride="30% 15% 11.6% 15%"
          contentClassName="flex flex-col justify-between"
        >
          {/* 「饰 · 剧团身份」 sits inside the top plaque, centred both ways (画板 7: plaque centre ≈ 19.7% down) */}
          <div
            className="intro-seq-item"
            style={{
              animationDelay: '180ms',
              position: 'absolute',
              left: '33%',
              right: '33%',
              top: '19.7%',
              transform: 'translateY(-50%)',
              textAlign: 'center',
              whiteSpace: 'nowrap',
              fontSize: 'clamp(11px, 1.1cqw, 13px)',
              letterSpacing: '0.12em',
              color: '#4A3226',
              fontWeight: 700,
            }}
          >
            <span style={{ color: '#a07a48', fontWeight: 400 }}>饰 · </span>
            {card.role}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'clamp(6px, 1.1vh, 10px)' }}>
            <div className="intro-seq-item" style={{ animationDelay: '700ms', display: 'flex', gap: 12, alignItems: 'baseline' }}>
              <span style={{ flex: 'none', width: 66, textAlign: 'right', fontSize: 12.5, letterSpacing: '0.06em', color: '#a07a48' }}>其人</span>
              <span style={{ fontSize: 'clamp(13px, 1.28cqw, 15.5px)', lineHeight: 1.6, color: '#4A3226' }}>{card.who}</span>
            </div>

            <div style={{ height: 1, background: 'linear-gradient(90deg, transparent, #c9a86a, transparent)' }} />

            <div className="intro-seq-item" style={{ animationDelay: '1280ms', display: 'flex', gap: 12, alignItems: 'baseline' }}>
              <span style={{ flex: 'none', width: 66, textAlign: 'right', fontSize: 12.5, letterSpacing: '0.06em', color: '#a07a48', whiteSpace: 'nowrap' }}>
                {card.quote_by.endsWith('说') ? card.quote_by : `${card.quote_by}说`}
              </span>
              <span style={{ fontSize: 'clamp(12.5px, 1.2cqw, 14.5px)', color: '#6a4a3a', lineHeight: 1.6 }}>{card.quote}</span>
            </div>
          </div>

          <div
            className="intro-seq-item"
            style={{
              animationDelay: '1800ms',
              textAlign: 'center',
              fontSize: 11.5,
              color: '#8E4A57',
              marginTop: 4,
            }}
          >
            已收录《幕间手册》 · 点击任意处继续
          </div>
        </KProportionalFrame>
      </div>
    </div>
  );
};
