import React, { useEffect, useMemo, useState } from 'react';
import {
  ApiSettings,
  GameConfig,
  GameState,
  ImprovFallbackEntry,
  MinigameRuntimeResult,
} from '../../types/game';
import { requestImprovJudgment } from '../../engine/apiClient';
import { KButton, KCandleRow, KHeader, KInputbar, KProportionalFrame } from '../ui/RococoPrimitives';
import { MinigameResultModal } from './MinigameResultModal';
import { Loader2 } from 'lucide-react';

interface ImprovMinigameProps {
  /** clap the day script will add for this grade (shown on the result card) */
  clapForGrade?: (grade: string) => number | undefined;
  eventId: string;
  hasThickSkin: boolean;
  apiSettings: ApiSettings;
  state: GameState;
  fallbackEntry?: ImprovFallbackEntry;
  paused?: boolean;
  config: GameConfig;
  onComplete: (result: MinigameRuntimeResult) => void;
}

function getAccidentSprite(eventId: string, desc: string): string {
  const s = `${eventId} ${desc}`;
  if (s.includes('猫') || s.includes('云') || s.includes('cat')) return './assets/ui/parts/mg_accident_cat_cloud.png';
  if (s.includes('假发') || s.includes('火') || s.includes('烛') || s.includes('wig')) return './assets/ui/parts/mg_accident_wig_fire.png';
  if (s.includes('忘') || s.includes('词') || s.includes('lines')) return './assets/ui/parts/mg_accident_forgot_lines.png';
  return './assets/ui/parts/mg_accident_hourglass.png';
}

export const ImprovMinigame: React.FC<ImprovMinigameProps> = ({
  clapForGrade,
  eventId,
  hasThickSkin,
  apiSettings,
  state,
  fallbackEntry,
  paused = false,
  config,
  onComplete,
}) => {
  const maxSeconds = hasThickSkin ? config.minigames.improv.thickSkinSec : config.minigames.improv.timeSec;
  const [secondsLeft, setSecondsLeft] = useState(maxSeconds);
  const [input, setInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [useFallbackChoices, setUseFallbackChoices] = useState(!apiSettings.testedOk || !apiSettings.apiKey);
  const [reactionView, setReactionView] = useState<{
    grade: '妙' | '可' | '砸';
    audience: string;
    partner: string;
  } | null>(null);
  const [pendingResult, setPendingResult] = useState<MinigameRuntimeResult | null>(null);

  // the event key (e.g. 序章_公爵抛词) is an internal name: show the written situation instead
  const eventDesc = fallbackEntry?.prompt || '台上出了岔子，所有人都看着你。';
  const accidentImg = getAccidentSprite(eventId, eventDesc);

  const shuffledOptions = useMemo(() => {
    const raw = fallbackEntry?.options || [];
    return [...raw].sort(() => Math.random() - 0.5);
  }, [fallbackEntry]);

  useEffect(() => {
    if (reactionView || submitting || useFallbackChoices || paused) return;
    const t = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          window.clearInterval(t);
          setUseFallbackChoices(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [reactionView, submitting, useFallbackChoices, paused]);

  const applyThickSkinUpgrade = (g: '妙' | '可' | '砸'): '妙' | '可' | '砸' => {
    if (!hasThickSkin) return g;
    if (g === '砸') return '可';
    if (g === '可') return '妙';
    return '妙';
  };

  const finalizeGrade = (rawGrade: '妙' | '可' | '砸', audience: string, partner: string) => {
    const finalGrade = applyThickSkinUpgrade(rawGrade);
    setReactionView({ grade: finalGrade, audience, partner });
  };

  const handleSubmitText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || submitting) return;
    setSubmitting(true);
    const res = await requestImprovJudgment(apiSettings, eventDesc, input.trim(), state);
    setSubmitting(false);
    if (!res) {
      setUseFallbackChoices(true);
      return;
    }
    finalizeGrade(res.grade, res.audience, res.partner);
  };

  const openSealModal = () => {
    if (!reactionView) return;
    const clapMap: Record<'妙' | '可' | '砸', number> = { 妙: 3, 可: 1, 砸: -1 };
    let clap = config.minigames.clap[reactionView.grade] ?? clapMap[reactionView.grade];
    const scripted = clapForGrade?.(reactionView.grade);
    if (scripted !== undefined) clap = scripted;
    setPendingResult({
      grade: reactionView.grade,
      clap,
      summaryText: `${reactionView.audience} ${reactionView.partner}`.trim(),
      statsText: `临场接话判定：${reactionView.grade}`,
    });
  };

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 66,
        background: 'rgba(18, 10, 12, 0.84)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '12px 3% 14px',
        color: '#4A3226',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
        <img
          src="./assets/ui/parts/mg_audience_strip_back.png"
          alt="观众席"
          style={{ width: 'min(760px, 90%)', height: 42, objectFit: 'cover', borderRadius: 6, opacity: 0.9 }}
        />
        <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <KHeader>
            <img src="./assets/ui/titles/tt_jixing.png" alt="即兴" style={{ height: 24, objectFit: 'contain' }} />
            <span style={{ marginLeft: 10, fontSize: 15.5, fontWeight: 700 }}>
              · 舞台突发 {hasThickSkin ? '（天赋：厚脸皮 +1 档）' : ''}
            </span>
          </KHeader>

          {!reactionView && !useFallbackChoices && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 12px', borderRadius: 999, background: '#F7EEDF', border: '1px solid #C9A35E' }}>
              <KCandleRow turnsLeft={Math.min(5, Math.max(0, Math.ceil((secondsLeft / maxSeconds) * 5)))} maxTurns={5} size={18} />
              <span style={{ fontSize: 12.5, fontWeight: 700, color: secondsLeft <= 6 ? '#8E4A57' : '#4A3226' }}>
                余 {secondsLeft} 秒
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Center Accident Plaque (k_letter2) */}
      <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '8px 0' }}>
        <div style={{ width: 'min(620px, 95vw)' }}>
          <KProportionalFrame
            kind="letter2"
            style={{ width: '100%' }}
            paddingOverride="10% 9.5% 9.5% 9.5%"
            contentClassName="flex flex-col justify-between"
          >
            {!reactionView ? (
              <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr', gap: 14, alignItems: 'center', height: '100%' }}>
                <img src={accidentImg} alt="突发事故" style={{ width: '100%', maxHeight: 130, objectFit: 'contain' }} />
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#8E4A57', marginBottom: 4 }}>台上一阵骚动——</div>
                  <div style={{ fontSize: 14.5, lineHeight: 1.65, fontWeight: 600 }}>{eventDesc}</div>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%' }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#8E4A57' }}>【台下席间】</div>
                  <div style={{ fontSize: 14, lineHeight: 1.6, marginBottom: 8 }}>{reactionView.audience}</div>
                  {reactionView.partner && (
                    <>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#A8803F' }}>【后台搭档】</div>
                      <div style={{ fontSize: 14, lineHeight: 1.6 }}>{reactionView.partner}</div>
                    </>
                  )}
                </div>
                <div style={{ textAlign: 'right', marginTop: 8 }}>
                  <KButton variant="short-pink" onClick={openSealModal}>
                    查看本场落印
                  </KButton>
                </div>
              </div>
            )}
          </KProportionalFrame>
        </div>
      </div>

      {/* Bottom: Input Bar OR Shuffled Fallback Options */}
      {!reactionView && (
        useFallbackChoices ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7, width: 'min(760px, 96%)', margin: '0 auto' }}>
            <div style={{ fontSize: 12.5, color: '#F7EEDF', textAlign: 'center' }}>
              急中生智——择一句顺口接上戏文：
            </div>
            {/* never a dead end: with no written options, at least let her mumble through */}
            {shuffledOptions.length === 0 && (
              <KButton
                variant="long-cream"
                heightPx={36}
                onClick={() => finalizeGrade('砸', '前排有人咳了一声，扇子又摇了起来。', '搭档：……先接着往下演吧。')}
              >
                支吾两句，硬着头皮演下去（砸）
              </KButton>
            )}
            {shuffledOptions.map((opt, i) => (
              <KButton
                key={i}
                variant="long-cream"
                heightPx={36}
                onClick={() => {
                  // a written narration reaction describes the house, not a partner's line (测试记录6 二-2)
                  const narrated = opt.isNarration || !opt.reactionSpeaker || opt.reactionSpeaker === '旁白';
                  finalizeGrade(
                    opt.grade,
                    narrated ? opt.reactionText : '前排贵妇停下摇扇，顺着你的词望向台灯。',
                    narrated ? '' : `${opt.reactionSpeaker}：${opt.reactionText}`
                  );
                }}
              >
                {opt.text}
              </KButton>
            ))}
          </div>
        ) : (
          <KInputbar tabLabel="你接词" style={{ marginTop: 26 }}>
            <form onSubmit={handleSubmitText} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10 }}>
              <input
                className="rococo-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="用剧中牧羊女或当场机变说出一句话，把冷场圆回来……"
                disabled={submitting}
                style={{ flex: 1, padding: '6px 10px' }}
              />
              <KButton type="submit" variant="short-pink" disabled={submitting || !input.trim()}>
                {submitting && <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />}
                <span>{submitting ? '看台下...' : '脱口接上'}</span>
              </KButton>
              <button
                type="button"
                onClick={() => setUseFallbackChoices(true)}
                style={{ background: 'none', border: 0, color: '#6E5446', fontSize: 12, cursor: 'pointer', textDecoration: 'underline' }}
              >
                看三个念头
              </button>
            </form>
          </KInputbar>
        )
      )}

      {pendingResult && (
        <MinigameResultModal
          title="临场救场"
          result={pendingResult}
          partnerName={reactionView?.partner ? "后台搭档" : "台下"}
          partnerQuote={reactionView?.partner || reactionView?.audience || '这一句接得巧，前排没人瞧出端倪。'}
          onConfirm={() => onComplete(pendingResult)}
        />
      )}
    </div>
  );
};
