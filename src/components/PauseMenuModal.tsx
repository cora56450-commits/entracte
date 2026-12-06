import React from 'react';
import { KButton } from './ui/RococoPrimitives';

interface PauseMenuModalProps {
  dateLabel: string;
  weekday: string;
  slotLabel: string;
  locationName: string;
  disableSave: boolean;
  onResume: () => void;
  onOpenSave: () => void;
  onOpenLoad: () => void;
  onOpenGallery: () => void;
  onOpenSettings: () => void;
  onReturnTitle: () => void;
}

/**
 * Intermission Pause Menu matching Board 017_PauseMenu & Appendix 2 #4.
 * Game auto-play and minigame timers pause cleanly while open.
 */
export const PauseMenuModal: React.FC<PauseMenuModalProps> = ({
  dateLabel,
  weekday,
  slotLabel,
  locationName,
  disableSave,
  onResume,
  onOpenSave,
  onOpenLoad,
  onOpenGallery,
  onOpenSettings,
  onReturnTitle,
}) => {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 86,
        background: 'rgba(18, 10, 12, 0.78)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        className="modal-animate"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
          width: 'min(420px, 92vw)',
        }}
      >
        <img
          src="./assets/ui/titles/tt_zhongchang.png"
          alt="中场休息"
          draggable={false}
          style={{ height: 42, width: 'auto', objectFit: 'contain', filter: 'drop-shadow(0 6px 14px rgba(0,0,0,0.6))' }}
        />

        <div style={{ fontSize: 13.5, color: '#F7EEDF', opacity: 0.9, letterSpacing: '0.08em', marginBottom: 8 }}>
          {dateLabel} · {weekday} · {slotLabel} · {locationName}
        </div>

        <KButton variant="long-pink" minWidthPx={230} heightPx={40} onClick={onResume}>
          回到台上
        </KButton>

        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
          <KButton
            variant="long-cream"
            minWidthPx={230}
            heightPx={40}
            disabled={disableSave}
            onClick={onOpenSave}
          >
            记进本子
          </KButton>
          {disableSave && (
            <span
              style={{
                position: 'absolute',
                left: 'calc(50% + 128px)',
                whiteSpace: 'nowrap',
                fontSize: 12,
                color: '#E7B9B4',
                textShadow: '0 1px 4px rgba(0,0,0,0.8)',
              }}
            >
              先把这一段演完
            </span>
          )}
        </div>

        <KButton variant="long-cream" minWidthPx={230} heightPx={40} onClick={onOpenLoad}>
          翻回旧页
        </KButton>

        <KButton variant="long-cream" minWidthPx={230} heightPx={40} onClick={onOpenGallery}>
          画廊
        </KButton>

        <KButton variant="long-cream" minWidthPx={230} heightPx={40} onClick={onOpenSettings}>
          后台设置
        </KButton>

        <KButton variant="long-cream" minWidthPx={230} heightPx={40} onClick={onReturnTitle}>
          回到标题
        </KButton>
      </div>
    </div>
  );
};
