import React from 'react';
import { MinigameRuntimeResult } from '../../types/game';
import { KButton, KProportionalFrame } from '../ui/RococoPrimitives';

interface MinigameResultModalProps {
  title: string;
  result: MinigameRuntimeResult;
  partnerName: string;
  partnerQuote: string;
  onConfirm: () => void;
}

const SEAL_BY_GRADE: Record<string, string> = {
  S: './assets/ui/parts/mg_seal_gold.png',
  妙: './assets/ui/parts/mg_seal_gold.png',
  A: './assets/ui/parts/mg_seal_pink.png',
  可: './assets/ui/parts/mg_seal_pink.png',
  B: './assets/ui/parts/mg_seal_blue.png',
  C: './assets/ui/parts/mg_seal_grey.png',
  砸: './assets/ui/parts/mg_seal_grey.png',
};

export const MinigameResultModal: React.FC<MinigameResultModalProps> = ({
  title,
  result,
  partnerName,
  partnerQuote,
  onConfirm,
}) => {
  const sealSrc = SEAL_BY_GRADE[result.grade] || './assets/ui/parts/mg_seal_blue.png';

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 75,
        background: 'rgba(18, 10, 12, 0.76)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div style={{ width: 'min(480px, 92vw)' }}>
        <KProportionalFrame
          kind="playbill2"
          style={{ width: '100%' }}
          paddingOverride="13% 12% 11% 12%"
          contentClassName="flex flex-col items-center justify-between text-center"
        >
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: '#8E4A57', letterSpacing: '0.1em' }}>{title} · 结算</div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, marginTop: 8 }}>
              <img src={sealSrc} alt={`评级 ${result.grade}`} style={{ width: 64, height: 64, objectFit: 'contain' }} />
              <div style={{ textAlign: 'left', color: '#4A3226' }}>
                <div style={{ fontSize: 22, fontWeight: 800 }}>评级：{result.grade}</div>
                {typeof result.percent === 'number' && (
                  <div style={{ fontSize: 13, color: '#6E5446' }}>完成度：{result.percent}%</div>
                )}
                <div style={{ fontSize: 13.5, fontWeight: 700, color: '#8E4A57' }}>
                  掌声 {result.clap >= 0 ? `+${result.clap}` : result.clap}
                  {typeof result.betWonDelta === 'number'
                    ? ` · 路易 ${result.betWonDelta >= 0 ? `+${result.betWonDelta}` : result.betWonDelta}`
                    : ''}
                </div>
              </div>
            </div>

            {result.statsText && (
              <div style={{ fontSize: 12, color: '#6E5446', marginTop: 6 }}>{result.statsText}</div>
            )}

            <div
              style={{
                marginTop: 10,
                padding: '8px 12px',
                borderRadius: 6,
                background: 'rgba(247,238,223,0.9)',
                borderLeft: '3px solid #C9A35E',
                textAlign: 'left',
                fontSize: 13,
                lineHeight: 1.55,
              }}
            >
              <strong style={{ color: '#8E4A57' }}>{partnerName}：</strong>
              <span>「{partnerQuote}」</span>
            </div>
          </div>

          <KButton type="button" variant="short-pink" minWidthPx={140} heightPx={36} onClick={onConfirm}>
            收下评语
          </KButton>
        </KProportionalFrame>
      </div>
    </div>
  );
};
