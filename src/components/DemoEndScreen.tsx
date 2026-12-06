import React, { useEffect, useState } from 'react';
import { KButton, KProportionalFrame } from './ui/RococoPrimitives';

interface DemoEndScreenProps {
  playbillLines?: string[];
  onReturnToTitle: () => void;
  onOpenGallery: () => void;
}

const DEFAULT_END_LINES = [
  '第一幕《迷途的爱神》·终',
  '下一幕：喜剧《错认的侍女》',
  '十二月十三日，星期六，读本与选角',
  '—— 敬请期待 ——',
];

/**
 * Epilogue screen matching Board 019_DemoEnd & Appendix 2 #9:
 * - 0.6s pure black hold -> dimmed title stage fade-in -> tt_diyimuzhong drop -> playbill float -> buttons fade in
 * - Renders script [playbill] lines verbatim, stays open until user chooses.
 */
export const DemoEndScreen: React.FC<DemoEndScreenProps> = ({
  playbillLines,
  onReturnToTitle,
  onOpenGallery,
}) => {
  const [phase, setPhase] = useState<'black' | 'stage' | 'title' | 'playbill' | 'buttons'>('black');

  useEffect(() => {
    const t1 = window.setTimeout(() => setPhase('stage'), 600);
    const t2 = window.setTimeout(() => setPhase('title'), 1100);
    const t3 = window.setTimeout(() => setPhase('playbill'), 1550);
    const t4 = window.setTimeout(() => setPhase('buttons'), 2050);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, []);

  const rawLines = playbillLines && playbillLines.length > 0 ? playbillLines : DEFAULT_END_LINES;
  // Separate "下一幕：..." if present so cartouche displays 下一幕 cleanly while parchment shows remaining playbill lines
  const actNotice = rawLines.find((l) => l.includes('《错认的侍女》') || l.startsWith('下一幕')) || rawLines[1] || rawLines[0];
  const innerLines = rawLines.map((l) => l.replace(/^下一幕：\s*/, ''));

  const showStage = phase !== 'black';
  const showTitle = phase === 'title' || phase === 'playbill' || phase === 'buttons';
  const showPlaybill = phase === 'playbill' || phase === 'buttons';
  const showButtons = phase === 'buttons';

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        background: '#090607',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      {/* Dimmed title stage backdrop */}
      <img
        src="./assets/title/title_stage.jpg"
        alt="谢幕舞台"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          opacity: showStage ? 0.34 : 0,
          transition: 'opacity 750ms ease',
        }}
      />

      {/* Top title graphic */}
      <div
        style={{
          position: 'relative',
          zIndex: 4,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          opacity: showTitle ? 1 : 0,
          transform: showTitle ? 'translateY(0)' : 'translateY(-14px)',
          transition: 'opacity 550ms var(--ease-out), transform 550ms var(--ease-out)',
          marginBottom: 14,
        }}
      >
        <img
          src="./assets/ui/titles/tt_diyimuzhong.png"
          alt="第一幕终"
          style={{ height: 46, objectFit: 'contain', filter: 'drop-shadow(0 6px 16px rgba(0,0,0,0.65))' }}
        />
        <div style={{ fontSize: 15, color: '#F7EEDF', letterSpacing: '0.18em', marginTop: 4, opacity: 0.9 }}>
          《迷途的爱神》
        </div>
      </div>

      {/* Playbill centerpiece carrying verbatim script lines */}
      <div
        style={{
          position: 'relative',
          zIndex: 4,
          width: 'min(420px, 88%)',
          opacity: showPlaybill ? 1 : 0,
          transform: showPlaybill ? 'translateY(0)' : 'translateY(16px)',
          transition: 'opacity 600ms var(--ease-out), transform 600ms var(--ease-out)',
        }}
      >
        <KProportionalFrame
          kind="playbill2"
          style={{ width: '100%' }}
          paddingOverride="11% 12% 11% 12%"
          contentClassName="flex flex-col items-center justify-between text-center"
        >
          <div style={{ marginTop: 22, fontSize: 13.5, fontWeight: 700, color: '#8E4A57', letterSpacing: '0.12em' }}>
            {actNotice.startsWith('下一幕') ? '下一幕' : '《迷途的爱神》'}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, margin: 'auto 0', color: '#4A3226' }}>
            {innerLines.map((line, i) => (
              <div
                key={i}
                style={{
                  fontSize: i <= 1 ? 16.5 : 13.5,
                  fontWeight: i <= 1 ? 700 : 500,
                  lineHeight: 1.65,
                }}
              >
                {line}
              </div>
            ))}
          </div>

          <div style={{ fontSize: 11, color: '#8C7466' }}>已自动保存「第一幕谢幕」档案</div>
        </KProportionalFrame>
      </div>

      {/* Action buttons below playbill */}
      <div
        style={{
          position: 'relative',
          zIndex: 5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 18,
          marginTop: 18,
          opacity: showButtons ? 1 : 0,
          transition: 'opacity 500ms ease',
        }}
      >
        <KButton variant="long-pink" minWidthPx={178} heightPx={38} onClick={onReturnToTitle}>
          回到标题
        </KButton>
        <KButton variant="long-cream" minWidthPx={178} heightPx={38} onClick={onOpenGallery}>
          去画廊看看
        </KButton>
      </div>
    </div>
  );
};
