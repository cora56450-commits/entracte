import React, { useState } from 'react';

export interface KButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'long-cream' | 'long-pink' | 'short-cream' | 'short-pink';
  heightPx?: number;
  minWidthPx?: number;
  children: React.ReactNode;
}

/**
 * 9-slice asset-backed button preserving decorative ribbon/gold border caps.
 */
export const KButton: React.FC<KButtonProps> = ({
  variant = 'long-cream',
  heightPx,
  minWidthPx,
  className = '',
  style,
  children,
  onMouseEnter,
  onMouseLeave,
  ...rest
}) => {
  const [hovered, setHovered] = useState(false);

  const isLong = variant.startsWith('long');
  const h = heightPx ?? (isLong ? 40 : 38);
  const w = minWidthPx ?? (isLong ? 176 : 112);

  let asset = './assets/ui/k/k_btn_long_cream.png';
  if (variant === 'long-cream') {
    asset = hovered && !rest.disabled ? './assets/ui/k/k_btn_long_hover.png' : './assets/ui/k/k_btn_long_cream.png';
  } else if (variant === 'long-pink') {
    asset = './assets/ui/k/k_btn_long_pink.png';
  } else if (variant === 'short-cream') {
    asset = './assets/ui/k/k_btn_short_cream.png';
  } else if (variant === 'short-pink') {
    asset = './assets/ui/k/k_btn_short_pink.png';
  }

  return (
    <button
      {...rest}
      onMouseEnter={(e) => {
        setHovered(true);
        onMouseEnter?.(e);
      }}
      onMouseLeave={(e) => {
        setHovered(false);
        onMouseLeave?.(e);
      }}
      className={`k-asset-btn ${className}`}
      style={{
        minWidth: w,
        height: h,
        padding: isLong ? '0 24px' : '0 16px',
        fontSize: 15,
        borderWidth: isLong ? '8px 34px' : '8px 24px',
        borderImageSource: `url("${asset}")`,
        borderImageSlice: isLong ? '15 64 15 64 fill' : '15 46 15 46 fill',
        borderImageWidth: isLong ? '9px 36px' : '9px 26px',
        borderImageRepeat: 'stretch',
        ...style,
      }}
    >
      {children}
    </button>
  );
};

/**
 * Top bar strip backed by k_topbar / k_topbar2 9-slice.
 */
export const KTopbar: React.FC<{
  slim?: boolean;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ slim = false, className = '', style, children }) => {
  const asset = slim ? './assets/ui/k/k_topbar2.png' : './assets/ui/k/k_topbar.png';
  return (
    <div
      className={`flex items-center justify-between ${className}`}
      style={{
        height: slim ? 46 : 52,
        padding: slim ? '2px 28px' : '2px 32px',
        borderStyle: 'solid',
        borderColor: 'transparent',
        borderWidth: slim ? '10px 90px' : '12px 104px',
        borderImageSource: `url("${asset}")`,
        borderImageSlice: slim ? '14 150 14 150 fill' : '18 170 18 170 fill',
        borderImageWidth: slim ? '10px 92px' : '12px 108px',
        borderImageRepeat: 'stretch',
        color: '#4A3226',
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/**
 * Centered header banner backed by k_header (parchment center shifted slightly lower per spec).
 */
export const KHeader: React.FC<{
  variant?: 1 | 2;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ variant = 1, className = '', style, children }) => {
  const asset = variant === 2 ? './assets/ui/k/k_header2.png' : './assets/ui/k/k_header.png';
  return (
    <div
      className={`inline-flex items-center justify-center ${className}`}
      style={{
        minWidth: 320,
        height: variant === 2 ? 72 : 62,
        padding: '3px 54px 0',
        borderStyle: 'solid',
        borderColor: 'transparent',
        borderWidth: variant === 2 ? '16px 70px' : '14px 66px',
        borderImageSource: `url("${asset}")`,
        borderImageSlice: variant === 2 ? '26 115 26 115 fill' : '22 115 22 115 fill',
        borderImageWidth: variant === 2 ? '16px 72px' : '14px 68px',
        borderImageRepeat: 'stretch',
        color: '#4A3226',
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/**
 * Input strip backed by k_inputbar / k_inputbar2 9-slice.
 */
export const KInputbar: React.FC<{
  compact?: boolean;
  /** Draws the pink tab as its own piece with this label (board 003 「你说」) instead of letting the
   *  9-slice smear the tab baked into k_inputbar.png (测试记录3 · 三-3). */
  tabLabel?: string;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ compact = false, tabLabel, className = '', style, children }) => {
  const asset = compact
    ? './assets/ui/k/k_inputbar2.png'
    : tabLabel !== undefined
    ? './assets/ui/k/k_inputbar_notab.png'
    : './assets/ui/k/k_inputbar.png';
  return (
    <div
      className={`flex items-center ${className}`}
      style={{
        minHeight: compact ? 52 : 62,
        padding: compact ? '6px 26px' : '6px 32px',
        borderStyle: 'solid',
        borderColor: 'transparent',
        borderWidth: compact ? '12px 48px' : '14px 58px',
        borderImageSource: `url("${asset}")`,
        borderImageSlice: compact ? '22 86 22 86 fill' : '24 110 24 110 fill',
        borderImageWidth: compact ? '12px 50px' : '14px 60px',
        borderImageRepeat: 'stretch',
        color: '#4A3226',
        position: 'relative',
        ...style,
      }}
    >
      {tabLabel !== undefined && !compact && (
        <div
          style={{
            position: 'absolute',
            left: -10,
            top: -30,
            width: 128,
            height: 36,
            backgroundImage: 'url("./assets/ui/k/k_inputbar_tab.png")',
            backgroundSize: '100% 100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 15,
            fontWeight: 700,
            letterSpacing: '0.5em',
            paddingLeft: '0.5em',
            color: '#4A3226',
            pointerEvents: 'none',
          }}
        >
          {tabLabel}
        </div>
      )}
      {children}
    </div>
  );
};

export type FrameAssetKind =
  | 'card'
  | 'card2'
  | 'panel'
  | 'panel2'
  | 'letter'
  | 'letter2'
  | 'playbill'
  | 'playbill2'
  | 'book';

const FRAME_RATIOS: Record<FrameAssetKind, { src: string; ratio: string; pad: string }> = {
  card: { src: './assets/ui/k/k_card.png', ratio: '277 / 354', pad: '24% 13.5% 13.5% 14.5%' },
  card2: { src: './assets/ui/k/k_card2.png', ratio: '218 / 302', pad: '15% 12% 13% 12%' },
  panel: { src: './assets/ui/k/k_panel.png', ratio: '303 / 481', pad: '11% 12% 11% 12%' },
  panel2: { src: './assets/ui/k/k_panel2.png', ratio: '242 / 317', pad: '13% 12% 12% 12%' },
  letter: { src: './assets/ui/k/k_letter.png', ratio: '610 / 376', pad: '12% 10% 11% 10%' },
  letter2: { src: './assets/ui/k/k_letter2.png', ratio: '435 / 257', pad: '12% 10% 11% 10%' },
  playbill: { src: './assets/ui/k/k_playbill.png', ratio: '497 / 409', pad: '13% 12% 12% 12%' },
  playbill2: { src: './assets/ui/k/k_playbill2.png', ratio: '394 / 323', pad: '13% 12% 12% 12%' },
  book: { src: './assets/ui/k/k_book.png', ratio: '688 / 440', pad: '7% 7% 9% 7%' },
};

/**
 * Fixed-aspect proportional asset frame (UI设计规范.md: cards/panels/letters never stretch).
 */
export const KProportionalFrame: React.FC<{
  kind: FrameAssetKind;
  className?: string;
  style?: React.CSSProperties;
  contentClassName?: string;
  contentStyle?: React.CSSProperties;
  paddingOverride?: string;
  children: React.ReactNode;
}> = ({ kind, className = '', style, contentClassName = '', contentStyle, paddingOverride, children }) => {
  const cfg = FRAME_RATIOS[kind];
  return (
    <div
      className={className}
      style={{
        position: 'relative',
        userSelect: 'none',
        aspectRatio: cfg.ratio,
        color: '#4A3226',
        ...style,
      }}
    >
      <img
        src={cfg.src}
        alt=""
        draggable={false}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          pointerEvents: 'none',
        }}
      />
      <div
        className={contentClassName}
        style={{
          position: 'relative',
          zIndex: 10,
          width: '100%',
          height: '100%',
          padding: paddingOverride ?? cfg.pad,
          ...contentStyle,
        }}
      >
        {children}
      </div>
    </div>
  );
};

export type NoteColor = 'pink' | 'yellow' | 'blue' | 'mint' | 'lilac' | 'cream';

/**
 * Sticky note tab/tag backed proportionally by k_note_*.png.
 */
export const KNoteButton: React.FC<{
  color: NoteColor;
  active?: boolean;
  onClick?: () => void;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ color, active = false, onClick, className = '', style, children }) => (
  <button
    type="button"
    onClick={onClick}
    className={className}
    style={{
      position: 'relative',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      border: 0,
      background: 'transparent',
      padding: '6px 14px',
      color: '#4A3226',
      cursor: 'pointer',
      transition: 'transform 150ms ease',
      minWidth: 88,
      minHeight: 36,
      transform: active ? 'scale(1.04)' : 'scale(1)',
      filter: active ? 'drop-shadow(0 3px 8px rgba(142,74,87,0.35))' : 'none',
      ...style,
    }}
  >
    <img
      src={`./assets/ui/k/k_note_${color}.png`}
      alt=""
      draggable={false}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        objectFit: 'fill',
        pointerEvents: 'none',
      }}
    />
    <span style={{ position: 'relative', zIndex: 10, textAlign: 'center', fontWeight: 700, letterSpacing: '0.04em', fontSize: 13 }}>
      {children}
    </span>
  </button>
);

/**
 * 8-candle counter row using candle_1_v2 / 2 / 3 / out_v2 with optional active flicker.
 */
export const KCandleRow: React.FC<{
  turnsLeft: number;
  maxTurns?: number;
  size?: number;
  flickerPhase?: boolean;
}> = ({ turnsLeft, maxTurns = 8, size = 34, flickerPhase = false }) => {
  return (
    <div className="flex items-center gap-0.5" title={`剩余蜡烛：${turnsLeft} / ${maxTurns}`}>
      {Array.from({ length: maxTurns }, (_, idx) => {
        const isLit = idx < turnsLeft;
        const isBurningFront = isLit && idx === turnsLeft - 1;
        const src = !isLit
          ? './assets/ui/k/candle_out_v2.png'
          : isBurningFront
          ? flickerPhase
            ? './assets/ui/k/candle_1_v2.png'
            : './assets/ui/k/candle_2_v2.png'
          : `./assets/ui/k/candle_${(idx % 3) + 1}_v2.png`;
        return (
          <img
            key={idx}
            src={src}
            alt={isLit ? '亮' : '熄'}
            draggable={false}
            style={{ width: size, height: size * 1.45, objectFit: 'contain' }}
          />
        );
      })}
    </div>
  );
};
