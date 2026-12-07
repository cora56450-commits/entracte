import React, { useEffect, useState } from 'react';
import { ChoiceOption } from '../types/game';
import { KButton, KProportionalFrame } from './ui/RococoPrimitives';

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
  /** a CG is on screen: choices go slightly translucent */
  overCg?: boolean;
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
  overCg = false,
}) => {
  const [visibleChars, setVisibleChars] = useState(text.length);
  // 测试记录5 三-4: a 【提示】 card that arrives together with choices is read first;
  // the choices appear once it is dismissed.
  const [hintAckFor, setHintAckFor] = useState<string | null>(null);
  const hintBlocksChoices = Boolean(isHint && text && choices && choices.length > 0 && hintAckFor !== text);
  const visibleChoices = hintBlocksChoices ? null : choices;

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
    if (hintBlocksChoices) {
      setHintAckFor(text);
      return;
    }
    if (choices && choices.length > 0) return;
    if (visibleChars < text.length) {
      setVisibleChars(text.length);
      return;
    }
    // reading past a hint counts as dismissing it, so choices it leads into show at once
    if (isHint) setHintAckFor(text);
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
      if (hintBlocksChoices) {
        if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
          e.preventDefault();
          setHintAckFor(text);
        }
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
          if (isHint) setHintAckFor(text);
          onAdvance();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shortcutsActive, choices, visibleChars, text, isHint, onAdvance, onChoose, hintBlocksChoices]);

  const displayedText = text.slice(0, visibleChars);

  return (
    <>
      {/* Choices (Cora 12/07, option B): centred on screen, stacked upward from just above the
          dialogue box — bottom edge ~y=450 of 720, so three rows span about y 330–450 (chest height). */}
      {visibleChoices && visibleChoices.length > 0 && (
        <div
          style={{
            position: 'absolute',
            bottom: '37.5%',
            left: '50%',
            transform: 'translateX(-50%)',
            width: 'min(620px, 90%)',
            zIndex: 36,
            display: 'flex',
            flexDirection: 'column',
            gap: 5,
            pointerEvents: 'auto',
            opacity: overCg ? 0.9 : 1,
          }}
        >
          {visibleChoices.map((opt, idx) => {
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
                  padding: '5px 18px',
                  lineHeight: 1.45,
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

    {/* B6: 【提示】 is the game talking, not a character: its own parchment card, no nameplate */}
    {isHint && text && (hintBlocksChoices || !(choices && choices.length > 0)) && (
      <div
        onClick={handleBoxClick}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 'calc(2.2% + 36px)',
          zIndex: 35,
          display: 'flex',
          justifyContent: 'center',
          pointerEvents: 'none',
        }}
      >
        {/* centring lives on the wrapper: modal-animate animates transform */}
        <div
          className="modal-animate"
          style={{
            width: 'min(460px, 60%)',
            cursor: 'pointer',
            pointerEvents: 'auto',
            filter: 'drop-shadow(0 12px 28px rgba(14, 8, 10, 0.55))',
          }}
        >
        <KProportionalFrame kind="letter2" style={{ width: '100%' }} paddingOverride="13% 14% 11% 14%" contentClassName="flex flex-col items-center justify-center text-center">
          <div style={{ fontSize: 12.5, letterSpacing: '0.4em', color: '#a07a48', marginBottom: 8, paddingLeft: '0.4em' }}>· 提 示 ·</div>
          <div style={{ fontSize: 15, lineHeight: 1.7, color: '#4A3226' }}>{displayedText}</div>
          <div style={{ fontSize: 11.5, color: '#8E4A57', marginTop: 10 }}>点击继续 ▸</div>
        </KProportionalFrame>
        </div>
      </div>
    )}

    {/* A choice with no line before it: show only the choices, not an empty 「舞台旁白」 frame */}
    {!isHint && (text || !(choices && choices.length > 0)) && (
    <div
      style={{
        position: 'absolute',
        left: '55.7%',
        transform: 'translateX(-50%)',
        bottom: 'calc(2.2% + 36px)',
        width: 'min(76cqw, 92%)',
        zIndex: 35,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        pointerEvents: 'none',
      }}
    >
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
            // Pink cartouche interior measured on dialog_frame.png: x 290–520, y 32–100 of 1610×355.
            left: '18.1%',
            width: '14.2%',
            top: '9%',
            height: '19.2%',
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
            {isNarration || !speaker || speaker === '旁白' ? '舞台旁白' : speaker}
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

        {/* 6 quick action buttons, centred under the dialogue box (Cora 12/07, 测试记录5 任务11-2) */}
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'absolute',
            left: '50%',
            transform: 'translateX(-50%)',
            whiteSpace: 'nowrap',
            // 12px above the screen bottom: the frame itself sits 2.2% + 36px up.
            bottom: 'calc(-24px - 1.24cqw)', // stage is 16:9, so 2.2% of height = 1.24cqw
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            opacity: 0.94,
            zIndex: 5,
          }}
        >
          <KButton variant="short-cream" minWidthPx={64} heightPx={32} style={{ fontSize: 14, padding: '0 12px' }} onClick={onOpenFanModal}>
            扇语
          </KButton>
          <KButton
            variant={autoPlay ? 'short-pink' : 'short-cream'}
            minWidthPx={64}
            heightPx={32}
            style={{ fontSize: 14, padding: '0 12px' }}
            onClick={onToggleAuto}
          >
            {autoPlay ? '自动中' : '自动'}
          </KButton>
          <KButton
            variant={fastForward ? 'short-pink' : 'short-cream'}
            minWidthPx={64}
            heightPx={32}
            style={{ fontSize: 14, padding: '0 12px' }}
            title="按住 Ctrl 或点击切换快进"
            onClick={onToggleFastForward}
          >
            {fastForward ? '快进中' : '快进'}
          </KButton>
          <KButton variant="short-cream" minWidthPx={64} heightPx={32} style={{ fontSize: 14, padding: '0 12px' }} onClick={onOpenLog}>
            回想
          </KButton>
          <KButton variant="short-cream" minWidthPx={64} heightPx={32} style={{ fontSize: 14, padding: '0 12px' }} onClick={onOpenHandbook}>
            手册
          </KButton>
          <KButton
            variant="short-cream"
            minWidthPx={64}
            heightPx={32}
            style={{ fontSize: 14, padding: '0 12px' }}
            title="隐藏界面（快捷键 H）"
            onClick={onHideUi}
          >
            隐藏
          </KButton>
        </div>
      </div>
    </div>
    )}
    </>
  );
};
