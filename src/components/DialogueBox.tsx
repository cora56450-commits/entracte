import React, { useEffect, useState } from 'react';
import { ChoiceOption } from '../types/game';
import { KButton } from './ui/RococoPrimitives';

interface DialogueBoxProps {
  speaker: string;
  text: string;
  isNarration: boolean;
  isHint: boolean;
  se?: string;
  choices: ChoiceOption[] | null;
  chosenKeys?: Set<string>;
  textSpeed?: 'slow' | 'normal' | 'fast';
  autoPlay: boolean;
  fastForward: boolean;
  shortcutsActive?: boolean;
  onToggleAuto: () => void;
  onToggleFastForward: () => void;
  onHideUi: () => void;
  onOpenFanModal: () => void;
  onOpenLog: () => void;
  onOpenHandbook: () => void;
  onAdvance: () => void;
  onChoose: (option: ChoiceOption) => void;
}

export const DialogueBox: React.FC<DialogueBoxProps> = ({
  speaker,
  text,
  isNarration,
  isHint,
  se,
  choices,
  chosenKeys,
  textSpeed = 'fast',
  autoPlay,
  fastForward,
  shortcutsActive = true,
  onToggleAuto,
  onToggleFastForward,
  onHideUi,
  onOpenFanModal,
  onOpenLog,
  onOpenHandbook,
  onAdvance,
  onChoose,
}) => {
  const [visibleChars, setVisibleChars] = useState(text.length);

  useEffect(() => {
    if (textSpeed === 'fast' || fastForward) {
      setVisibleChars(text.length);
      return;
    }
    setVisibleChars(0);
    const stepMs = textSpeed === 'slow' ? 32 : 17;
    const id = window.setInterval(() => {
      setVisibleChars((prev) => {
        if (prev >= text.length) {
          window.clearInterval(id);
          return text.length;
        }
        return prev + 1;
      });
    }, stepMs);
    return () => window.clearInterval(id);
  }, [text, textSpeed, fastForward]);

  const handleBoxClick = () => {
    if (choices && choices.length > 0) return;
    if (visibleChars < text.length) {
      setVisibleChars(text.length);
      return;
    }
    onAdvance();
  };

  useEffect(() => {
    if (!shortcutsActive) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (choices && choices.length > 0) {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < choices.length) {
          e.preventDefault();
          onChoose(choices[idx]);
        }
        return;
      }
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
        e.preventDefault();
        if (visibleChars < text.length) {
          setVisibleChars(text.length);
        } else {
          onAdvance();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shortcutsActive, choices, visibleChars, text.length, onAdvance, onChoose]);

  const displayedText = text.slice(0, visibleChars);

  return (
    <div
      style={{
        position: 'absolute',
        left: '55.7%',
        transform: 'translateX(-50%)',
        bottom: '2.2%',
        width: 'min(76cqw, 92%)',
        zIndex: 35,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        pointerEvents: 'none',
      }}
    >
      {/* Choice buttons stacked cleanly above the frame */}
      {choices && choices.length > 0 && (
        <div
          style={{
            width: 'min(82%, 620px)',
            display: 'flex',
            flexDirection: 'column',
            gap: 7,
            marginBottom: 10,
            pointerEvents: 'auto',
          }}
        >
          {choices.map((opt, idx) => {
            const wasChosen = Boolean(opt.choiceKey && chosenKeys?.has(opt.choiceKey));
            return (
              <button
                key={`${opt.target}-${idx}`}
                type="button"
                onClick={() => onChoose(opt)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '9px 18px',
                  borderRadius: 10,
                  background: opt.text.includes('打扇语')
                    ? 'linear-gradient(180deg, rgba(247, 238, 223, 0.96) 0%, rgba(231, 185, 180, 0.94) 100%)'
                    : 'linear-gradient(180deg, rgba(247, 238, 223, 0.96) 0%, rgba(238, 222, 198, 0.96) 100%)',
                  border: '1.5px solid #A8803F',
                  boxShadow: '0 6px 18px rgba(22, 12, 14, 0.36)',
                  color: wasChosen ? '#8C7466' : '#4A3226',
                  fontFamily: 'inherit',
                  fontSize: 'clamp(13px, 1.35cqw, 16px)',
                  fontWeight: 600,
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                <span
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    background: wasChosen ? 'rgba(201,163,94,0.55)' : '#C9A35E',
                    color: wasChosen ? '#6E5446' : '#4A3226',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 12,
                    flexShrink: 0,
                  }}
                >
                  {idx + 1}
                </span>
                <span style={{ flex: 1 }}>
                  {opt.text}
                  {wasChosen && (
                    <span style={{ marginLeft: 8, fontSize: 12.5, color: '#8E4A57', fontWeight: 700 }}>
                      ✓
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Sound effect tag */}
      {se && (
        <div
          style={{
            alignSelf: 'flex-start',
            marginLeft: '11%',
            marginBottom: 4,
            padding: '2px 10px',
            borderRadius: 999,
            background: 'rgba(29, 20, 22, 0.78)',
            border: '1px solid #C9A35E',
            color: '#F7EEDF',
            fontSize: 12,
          }}
        >
          ♪ {se}
        </div>
      )}

      {/* Official dialog_frame.png proportional container (1610 x 355) */}
      <div
        onClick={handleBoxClick}
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '1610 / 355',
          minHeight: 138,
          cursor: choices && choices.length > 0 ? 'default' : 'pointer',
          pointerEvents: 'auto',
          filter: 'drop-shadow(0 12px 28px rgba(14, 8, 10, 0.55))',
        }}
      >
        <img
          src="./assets/ui/parts/dialog_frame.png"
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

        {/* Built-in upper-left pink speaker cartouche */}
        <div
          style={{
            position: 'absolute',
            left: '12.2%',
            width: '21.5%',
            top: '6.8%',
            height: '19.5%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <span
            style={{
              fontSize: 'clamp(12px, 1.35cqw, 16.5px)',
              fontWeight: 700,
              letterSpacing: '0.06em',
              color: isHint ? '#8E4A57' : isNarration ? '#6E5446' : '#4A3226',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {isHint ? '提示' : isNarration || !speaker || speaker === '旁白' ? '舞台旁白' : speaker}
          </span>
        </div>

        {/* Main script text region inside parchment body */}
        <div
          className="parchment-scroll"
          style={{
            position: 'absolute',
            // Content area measured from dialog_frame.png: left flourish reaches 10.8% at the first
            // text line, so keep >=12px clear (UI设计规范 rule 3).
            left: '12.4%',
            right: '12.4%',
            top: '32%',
            bottom: '20%',
            overflowY: 'auto',
            color: isHint ? '#8E4A57' : '#4A3226',
            fontSize: 'clamp(14px, 1.55cqw, 18.5px)',
            lineHeight: 1.66,
            fontStyle: isNarration ? 'italic' : 'normal',
            paddingRight: 8,
          }}
        >
          {displayedText}
        </div>

        {/* Lower-right 6 quick action buttons sitting along gold rim (002_Dialogue.png) */}
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'absolute',
            right: '9%',
            bottom: '-6%',
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            opacity: 0.94,
            zIndex: 5,
          }}
        >
          <KButton variant="short-cream" minWidthPx={54} heightPx={26} style={{ fontSize: 12, padding: '0 10px' }} onClick={onOpenFanModal}>
            扇语
          </KButton>
          <KButton
            variant={autoPlay ? 'short-pink' : 'short-cream'}
            minWidthPx={54}
            heightPx={26}
            style={{ fontSize: 12, padding: '0 10px' }}
            onClick={onToggleAuto}
          >
            {autoPlay ? '自动中' : '自动'}
          </KButton>
          <KButton
            variant={fastForward ? 'short-pink' : 'short-cream'}
            minWidthPx={54}
            heightPx={26}
            style={{ fontSize: 12, padding: '0 10px' }}
            title="按住 Ctrl 或点击切换快进"
            onClick={onToggleFastForward}
          >
            {fastForward ? '快进中' : '快进'}
          </KButton>
          <KButton variant="short-cream" minWidthPx={54} heightPx={26} style={{ fontSize: 12, padding: '0 10px' }} onClick={onOpenLog}>
            回想
          </KButton>
          <KButton variant="short-cream" minWidthPx={54} heightPx={26} style={{ fontSize: 12, padding: '0 10px' }} onClick={onOpenHandbook}>
            手册
          </KButton>
          <KButton
            variant="short-cream"
            minWidthPx={54}
            heightPx={26}
            style={{ fontSize: 12, padding: '0 10px' }}
            title="隐藏界面（快捷键 H）"
            onClick={onHideUi}
          >
            隐藏
          </KButton>
        </div>
      </div>
    </div>
  );
};
