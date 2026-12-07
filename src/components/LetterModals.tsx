import React, { useState } from 'react';
import { ApiSettings, GameState, ParsedFallbackData } from '../types/game';
import { requestLetterMotherOpening } from '../engine/apiClient';
import { KButton, KHeader, KProportionalFrame } from './ui/RococoPrimitives';
import { Loader2 } from 'lucide-react';

export const LetterReadModal: React.FC<{
  lines: string[];
  onClose: () => void;
}> = ({ lines, onClose }) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      zIndex: 55,
      background: 'rgba(20, 12, 14, 0.76)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 16,
    }}
  >
    <div style={{ width: 'min(640px, 95vw)' }}>
      <KProportionalFrame
        kind="letter"
        style={{ width: '100%' }}
        paddingOverride="9% 9% 9% 9%"
        contentClassName="flex flex-col justify-between"
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <span style={{ fontSize: 18, fontWeight: 700, color: '#8E4A57' }}>家书 · 母亲来信</span>
          <img src="./assets/ui/parts/mg_seal_pink.png" alt="家族封蜡" style={{ width: 42, height: 42, objectFit: 'contain' }} />
        </div>
        <div
          className="parchment-scroll"
          style={{ flex: 1, overflowY: 'auto', fontSize: 15, lineHeight: 1.85, whiteSpace: 'pre-line', color: '#4A3226' }}
        >
          {lines.join('\n\n')}
        </div>
      </KProportionalFrame>
      {/* 测试记录5 三-2: the button sits under the letter, not over its last line */}
      <div style={{ display: 'flex', justifyContent: 'center', marginTop: 10 }}>
        <KButton type="button" variant="short-pink" onClick={onClose}>
          展开信纸回信
        </KButton>
      </div>
    </div>
  </div>
);

export const LetterReplyModal: React.FC<{
  hint: string;
  apiSettings: ApiSettings;
  state: GameState;
  fallback: ParsedFallbackData;
  onSubmit: (replyText: string, motherNextOpening: string) => void;
}> = ({ hint, apiSettings, state, fallback, onSubmit }) => {
  const [reply, setReply] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [fallbackMode, setFallbackMode] = useState(!apiSettings.testedOk || !apiSettings.apiKey);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reply.trim() || submitting) return;
    setSubmitting(true);
    const opening = await requestLetterMotherOpening(apiSettings, reply.trim(), state);
    setSubmitting(false);
    if (!opening) {
      setFallbackMode(true);
      return;
    }
    onSubmit(reply.trim(), opening);
  };

  const handleFallbackTone = (tone: '报喜' | '报忧' | '撒谎') => {
    const labelMap: Record<typeof tone, string> = {
      报喜: '（寄出一封报喜的信：写满谢幕掌声与夫人的一瞥）',
      报忧: '（如实写了第三排与后台流言，请母亲不必挂念）',
      撒谎: '（咬着笔杆编了一整页公爵改词与热巧克力的体面话）',
    };
    onSubmit(labelMap[tone], fallback.letterFallbacks[tone] || '');
  };

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 56,
        background: 'rgba(20, 12, 14, 0.76)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      {/* same letter paper as the mother's letter (9-slice k_letter), not a white panel */}
      <div
        className="modal-animate"
        style={{
          width: 'min(600px, 94vw)',
          boxSizing: 'border-box',
          borderStyle: 'solid',
          borderColor: 'transparent',
          borderWidth: '50px 74px 64px',
          borderImageSource: 'url("./assets/ui/k/k_letter.png")',
          borderImageSlice: '100 120 100 120 fill',
          borderImageWidth: '80px 96px',
          borderImageRepeat: 'stretch',
          color: '#4A3226',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <img src="./assets/ui/parts/letter.png" alt="" style={{ width: 38, objectFit: 'contain' }} />
          <div style={{ fontSize: 18, fontWeight: 700, color: '#A8803F' }}>提笔写一封回信</div>
        </div>
        <p style={{ fontSize: 13.5, color: '#6E5446', margin: '0 0 12px' }}>{hint}</p>

        {fallbackMode ? (
          <div style={{ display: 'grid', gap: 8 }}>
            <div style={{ fontSize: 12.5, color: '#8E4A57', marginBottom: 4 }}>
              当前为剧本代笔回信方式（母亲第二幕回信将呼应此语气）：
            </div>
            {(['报喜', '报忧', '撒谎'] as const).map((tone) => (
              <KButton key={tone} type="button" variant="long-cream" minWidthPx={360} onClick={() => handleFallbackTone(tone)}>
                寄一封「{tone}」的家书
              </KButton>
            ))}
          </div>
        ) : (
          <form onSubmit={handleSend} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <textarea
              className="rococo-textarea"
              rows={5}
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              placeholder="母亲大人膝下……第一幕首演已毕……"
              disabled={submitting}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button
                type="button"
                onClick={() => setFallbackMode(true)}
                style={{ background: 'none', border: 0, color: '#6E5446', fontSize: 12.5, cursor: 'pointer', textDecoration: 'underline' }}
              >
                改用预置语气回信
              </button>
              <KButton type="submit" variant="short-pink" disabled={submitting || !reply.trim()}>
                {submitting && <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />}
                <span>{submitting ? '封蜡中...' : '封蜡寄出'}</span>
              </KButton>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export const MatchmakerListModal: React.FC<{
  lines: string[];
  onClose: () => void;
}> = ({ lines, onClose }) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      zIndex: 55,
      background: 'rgba(18, 10, 12, 0.78)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 16,
    }}
  >
    <div style={{ width: 'min(520px, 94vw)' }}>
      <KProportionalFrame
        kind="playbill2"
        style={{ width: '100%' }}
        paddingOverride="15.5% 15.5% 12% 15.5%"
        contentClassName="flex flex-col items-center justify-between text-center"
      >
        {/* 测试记录5 三-3: short enough for the shell plaque, and it is the aunt's list */}
        <div style={{ fontSize: 15.5, fontWeight: 700, color: '#8E4A57', whiteSpace: 'nowrap' }}>姑母的媒人清单</div>
        <div
          className="parchment-scroll"
          style={{
            margin: '8px 0',
            width: '100%',
            overflowY: 'auto',
            textAlign: 'left',
            fontSize: 14,
            lineHeight: 1.85,
            background: 'rgba(247, 238, 223, 0.75)',
            borderRadius: 6,
            padding: '10px 14px',
          }}
        >
          {lines.map((l, i) => (
            <div key={i}>{l}</div>
          ))}
        </div>
        <KButton type="button" variant="short-cream" onClick={onClose}>
          暂且折起收进本子
        </KButton>
      </KProportionalFrame>
    </div>
  </div>
);

export const PremiereResultModal: React.FC<{
  lines: string[];
  clap: number;
  onClose: () => void;
}> = ({ lines, clap, onClose }) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      zIndex: 55,
      background: 'rgba(18, 10, 12, 0.82)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 16,
    }}
  >
    <div
      className="rococo-lace-overlay modal-animate"
      style={{
        width: 'min(540px, 94vw)',
        borderRadius: 12,
        border: '1.5px solid #C9A35E',
        padding: '20px 26px',
        textAlign: 'center',
        color: '#4A3226',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
        <KHeader>
          <span style={{ fontSize: 18, fontWeight: 700, letterSpacing: '0.1em' }}>首演总评 · 谢幕账册</span>
        </KHeader>
      </div>
      <div style={{ fontSize: 13.5, color: '#8E4A57', fontWeight: 700, marginBottom: 10 }}>
        当前累计掌声：{clap}
      </div>
      <div
        style={{
          textAlign: 'left',
          fontSize: 14.5,
          lineHeight: 1.85,
          background: 'rgba(247, 238, 223, 0.88)',
          padding: '12px 16px',
          borderRadius: 8,
          border: '1px solid #C9A35E',
        }}
      >
        {lines.map((l, i) => (
          <div key={i}>{l}</div>
        ))}
      </div>
      <div style={{ marginTop: 16 }}>
        <KButton type="button" variant="long-pink" onClick={onClose}>
          退回后台
        </KButton>
      </div>
    </div>
  </div>
);
