import React, { useEffect, useRef, useState } from 'react';
import { loadGalleryMeta } from '../engine/saveManager';
import { KHeader, KNoteButton, KTopbar } from './ui/RococoPrimitives';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

interface GalleryModalProps {
  onClose: () => void;
}

// Strict story order specified in Appendix 2 #1 & Board 016
const ACT1_CGS = [
  { id: 'cg01', title: '他倒下的时候，看见了你' },
  { id: 'cg02', title: '左脸给观众，右脸给朋友' },
  { id: 'cg06', title: '只为了星期四再死一遍' },
  { id: 'cg07', title: '明天同一时间' },
  { id: 'cg09', title: '对了' },
  { id: 'cg03', title: '这次一定不卡' },
  { id: 'cg08', title: '他身边没有人' },
  { id: 'cg04', title: '烛火未熄，谁肯先退场？' },
  { id: 'cg05', title: '公爵请客' },
];

export const GalleryModal: React.FC<GalleryModalProps> = ({ onClose }) => {
  const meta = loadGalleryMeta();
  const unlockedCgs = ACT1_CGS.filter((c) => meta.seenCgs.includes(c.id));
  const [viewerIdx, setViewerIdx] = useState<number | null>(null);
  const [controlsVisible, setControlsVisible] = useState(true);
  const idleTimerRef = useRef<number | null>(null);

  const resetIdleTimer = () => {
    setControlsVisible(true);
    if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
    idleTimerRef.current = window.setTimeout(() => {
      setControlsVisible(false);
    }, 3000);
  };

  useEffect(() => {
    if (viewerIdx === null) return;
    resetIdleTimer();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setViewerIdx(null);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        resetIdleTimer();
        setViewerIdx((idx) => (idx === null ? null : (idx - 1 + unlockedCgs.length) % unlockedCgs.length));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        resetIdleTimer();
        setViewerIdx((idx) => (idx === null ? null : (idx + 1) % unlockedCgs.length));
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [viewerIdx, unlockedCgs.length]);

  useEffect(() => {
    if (viewerIdx !== null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [viewerIdx, onClose]);

  const currentViewCg = viewerIdx !== null ? unlockedCgs[viewerIdx] : null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 92,
        background: 'rgba(18, 10, 12, 0.8)',
        backdropFilter: 'blur(5px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        className="rococo-lace-overlay modal-animate"
        style={{
          width: 'min(920px, 92vw)',
          maxHeight: '92vh',
          borderRadius: 12,
          border: '1.5px solid #A8803F',
          boxShadow: '0 22px 64px rgba(0,0,0,0.68)',
          padding: '14px 22px 18px',
          position: 'relative',
          color: '#4A3226',
          display: 'flex',
          flexDirection: 'column',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭画廊"
          style={{
            position: 'absolute',
            top: 14,
            right: 14,
            width: 34,
            height: 34,
            borderRadius: '50%',
            border: '1.5px solid #C9A35E',
            background: '#F7EEDF',
            color: '#4A3226',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <X size={16} />
        </button>

        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 10 }}>
          <KHeader>
            <img src="./assets/ui/titles/tt_hualang.png" alt="画廊" style={{ height: 26, objectFit: 'contain' }} />
          </KHeader>
        </div>

        {/* Left sticky act tabs (016_Gallery.png) + Right 3x3 CG Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '116px 1fr', gap: 16, alignItems: 'start', minHeight: 0 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 6 }}>
            <KNoteButton color="pink" active style={{ width: '100%' }}>
              第一幕
            </KNoteButton>
            {(['第二幕', '幕间剧', '谢幕'] as const).map((lockedAct) => (
              <div
                key={lockedAct}
                title="第一幕暂未收录"
                style={{
                  position: 'relative',
                  minHeight: 36,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: 0.45,
                  filter: 'grayscale(0.75)',
                  cursor: 'not-allowed',
                  userSelect: 'none',
                }}
              >
                <img
                  src="./assets/ui/k/k_note_cream.png"
                  alt=""
                  draggable={false}
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'fill' }}
                />
                <span style={{ position: 'relative', zIndex: 1, fontSize: 13, fontWeight: 700, color: '#6E5446' }}>
                  {lockedAct}
                </span>
              </div>
            ))}

            <div style={{ textAlign: 'center', marginTop: 10, fontSize: 13, color: '#6E5446' }}>
              <div>已上演</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: '#8E4A57', marginTop: 2 }}>
                {unlockedCgs.length} / 9
              </div>
            </div>
          </div>

          {/* 3x3 CG Slots Grid */}
          <div
            className="parchment-scroll"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: '10px 14px',
              maxHeight: '76vh',
              overflowY: 'auto',
              paddingRight: 2,
            }}
          >
            {ACT1_CGS.map((cg) => {
              const unlocked = meta.seenCgs.includes(cg.id);
              const unlockedOrderIdx = unlockedCgs.findIndex((x) => x.id === cg.id);

              return (
                <div
                  key={cg.id}
                  onClick={() => {
                    if (unlocked && unlockedOrderIdx !== -1) {
                      setViewerIdx(unlockedOrderIdx);
                    }
                  }}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    cursor: unlocked ? 'pointer' : 'default',
                  }}
                >
                  {/* 画板 16: k_letter2 small frame; thumbnail inset 36px left/right, 27px top/bottom
                      on the 266×157 cell (13.5% / 17.2%), clear of the corner roses. */}
                  <div
                    style={{
                      position: 'relative',
                      width: '100%',
                      aspectRatio: '435 / 257',
                      filter: unlocked ? 'drop-shadow(0 6px 12px rgba(42,25,22,0.22))' : 'none',
                    }}
                  >
                    <img
                      src="./assets/ui/k/k_letter2.png"
                      alt=""
                      draggable={false}
                      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        left: '13.5%',
                        right: '13.5%',
                        top: '17.2%',
                        bottom: '17.2%',
                        borderRadius: 3,
                        overflow: 'hidden',
                        background: '#8c7d74',
                      }}
                    >
                      {unlocked ? (
                        <img
                          src={`./assets/cg/${cg.id}.png`}
                          alt={cg.title}
                          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '100%',
                            height: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#F7EEDF',
                            fontSize: 13.5,
                            letterSpacing: '0.3em',
                          }}
                        >
                          尚未上演
                        </div>
                      )}
                    </div>
                  </div>
                  <div
                    style={{
                      marginTop: 5,
                      fontSize: 12.5,
                      fontWeight: 600,
                      color: unlocked ? '#4A3226' : '#8C7466',
                      textAlign: 'center',
                    }}
                  >
                    {unlocked ? cg.title : '？？？'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Board 016b_GalleryView Fullscreen CG Viewer */}
      {currentViewCg && viewerIdx !== null && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            setControlsVisible((v) => {
              const next = !v;
              if (next) resetIdleTimer();
              return next;
            });
          }}
          onMouseMove={resetIdleTimer}
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setViewerIdx(null);
          }}
          onWheel={(e) => {
            e.stopPropagation();
            if (unlockedCgs.length <= 1) return;
            resetIdleTimer();
            if (e.deltaY > 0) {
              setViewerIdx((idx) => (idx === null ? null : (idx + 1) % unlockedCgs.length));
            } else if (e.deltaY < 0) {
              setViewerIdx((idx) => (idx === null ? null : (idx - 1 + unlockedCgs.length) % unlockedCgs.length));
            }
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 110,
            background: '#11090b',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <img
            src={`./assets/cg/${currentViewCg.id}.png`}
            alt={currentViewCg.title}
            draggable={false}
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />

          {/* Top-right close button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setViewerIdx(null);
            }}
            aria-label="返回画廊"
            style={{
              position: 'fixed',
              top: 18,
              right: 20,
              width: 38,
              height: 38,
              borderRadius: '50%',
              border: '1.5px solid #C9A35E',
              background: 'rgba(247, 238, 223, 0.92)',
              color: '#4A3226',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: controlsVisible ? 1 : 0,
              pointerEvents: controlsVisible ? 'auto' : 'none',
              transition: 'opacity 320ms ease',
            }}
          >
            <X size={18} />
          </button>

          {/* Bottom compact caption & unlocked navigation bar */}
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'fixed',
              bottom: 18,
              left: '50%',
              transform: 'translateX(-50%)',
              width: 'min(620px, 90vw)',
              opacity: controlsVisible ? 1 : 0,
              pointerEvents: controlsVisible ? 'auto' : 'none',
              transition: 'opacity 320ms ease',
            }}
          >
            <KTopbar slim>
              <button
                type="button"
                aria-label="上一张"
                onClick={() => {
                  resetIdleTimer();
                  setViewerIdx((viewerIdx - 1 + unlockedCgs.length) % unlockedCgs.length);
                }}
                style={{ background: 'none', border: 0, cursor: 'pointer', color: '#4A3226', display: 'flex', alignItems: 'center' }}
              >
                <ChevronLeft size={18} />
              </button>

              <div style={{ fontSize: 14, fontWeight: 700, color: '#4A3226', textAlign: 'center' }}>
                <span style={{ color: '#8E4A57', marginRight: 10 }}>
                  {viewerIdx + 1} / {unlockedCgs.length}
                </span>
                <span>{currentViewCg.title}</span>
              </div>

              <button
                type="button"
                aria-label="下一张"
                onClick={() => {
                  resetIdleTimer();
                  setViewerIdx((viewerIdx + 1) % unlockedCgs.length);
                }}
                style={{ background: 'none', border: 0, cursor: 'pointer', color: '#4A3226', display: 'flex', alignItems: 'center' }}
              >
                <ChevronRight size={18} />
              </button>
            </KTopbar>
          </div>
        </div>
      )}
    </div>
  );
};
