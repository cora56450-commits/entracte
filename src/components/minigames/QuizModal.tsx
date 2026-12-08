import React, { useState } from 'react';
import { QuizQuestion } from '../../types/game';
import { KButton, KHeader } from '../ui/RococoPrimitives';

interface QuizModalProps {
  questions: QuizQuestion[];
  onComplete: (correctCount: number) => void;
}

export const QuizModal: React.FC<QuizModalProps> = ({ questions, onComplete }) => {
  const [idx, setIdx] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [pickedIdx, setPickedIdx] = useState<number | null>(null);

  const cur = questions[idx];
  if (!cur) return null;

  const handleSelect = (opt: QuizQuestion['options'][number], i: number) => {
    if (feedback) return;
    setPickedIdx(i);
    if (opt.isCorrect) {
      setCorrectCount((c) => c + 1);
      setFeedback({ ok: true, text: opt.rightFeedback || '吕西安满意地扬起下巴：「正是如此。」' });
    } else {
      setFeedback({ ok: false, text: opt.wrongFeedback || '吕西安摇了摇头，叹气示范了一遍。' });
    }
  };

  const handleNext = () => {
    setFeedback(null);
    setPickedIdx(null);
    if (idx + 1 < questions.length) {
      setIdx(idx + 1);
    } else {
      onComplete(correctCount);
    }
  };

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 66,
        background: 'rgba(18, 10, 12, 0.78)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        className="rococo-lace-overlay modal-animate"
        style={{
          width: 'min(780px, 95vw)',
          borderRadius: 12,
          border: '1.5px solid #A8803F',
          padding: '18px 24px 22px',
          color: '#4A3226',
          display: 'grid',
          gridTemplateColumns: '1fr minmax(150px, 210px)',
          gap: 16,
          alignItems: 'center',
        }}
      >
        <div>
          <div style={{ marginBottom: 10 }}>
            <KHeader>
              <span style={{ fontSize: 16.5, fontWeight: 700 }}>
                礼仪考校 · 第 {idx + 1} / {questions.length} 问
              </span>
            </KHeader>
          </div>

          {/* 测试记录4 8-5: the question card grows with its text (k_letter 9-slice) */}
          <div
            style={{
              borderStyle: 'solid',
              borderColor: 'transparent',
              borderWidth: '34px 56px 30px',
              borderImageSource: 'url("./assets/ui/k/k_letter.png")',
              borderImageSlice: '100 120 100 120 fill',
              borderImageWidth: '56px 70px',
              borderImageRepeat: 'stretch',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 15.5, fontWeight: 700, lineHeight: 1.65 }}>{cur.prompt}</div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
            {cur.options.map((opt, i) => {
              const picked = pickedIdx === i;
              // after answering: the pick stays pink with ✓/✗; a missed right answer is marked ✓ too
              const mark = feedback ? (picked ? (opt.isCorrect ? '✓ ' : '✗ ') : opt.isCorrect ? '✓ ' : '') : '';
              return (
                <KButton
                  key={i}
                  variant={picked ? 'long-pink' : 'long-cream'}
                  heightPx={38}
                  disabled={Boolean(feedback) && !picked && !opt.isCorrect}
                  onClick={() => handleSelect(opt, i)}
                  style={feedback && !picked && !opt.isCorrect ? { opacity: 0.55 } : undefined}
                >
                  {mark && (
                    <span style={{ color: opt.isCorrect ? '#3F7A4A' : '#8E4A57', fontWeight: 800 }}>{mark}</span>
                  )}
                  {opt.text}
                </KButton>
              );
            })}
          </div>

          {feedback && (
            <div
              style={{
                marginTop: 12,
                padding: '10px 14px',
                borderRadius: 8,
                background: feedback.ok ? 'rgba(201,163,94,0.22)' : 'rgba(142,74,87,0.14)',
                border: feedback.ok ? '1px solid #C9A35E' : '1px solid #8E4A57',
                fontSize: 13.5,
                lineHeight: 1.55,
              }}
            >
              <div>{feedback.text}</div>
              <div style={{ textAlign: 'right', marginTop: 8 }}>
                <KButton variant="short-pink" onClick={handleNext}>
                  {idx + 1 < questions.length ? '下一题' : '结束礼仪课'}
                </KButton>
              </div>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <img
            src="./assets/portraits/lucien_cut.png"
            alt="吕西安"
            style={{ maxHeight: 300, width: 'auto', objectFit: 'contain', filter: 'drop-shadow(0 8px 18px rgba(0,0,0,0.4))' }}
          />
          <div style={{ fontSize: 12, color: '#6E5446', marginTop: 4 }}>吕西安正在三面镜前挑刺</div>
        </div>
      </div>
    </div>
  );
};
