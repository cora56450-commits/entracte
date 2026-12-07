import React, { useEffect } from 'react';
import { FreeTalkTurn, GameConfig, GameState } from '../types/game';
import { KButton } from './ui/RococoPrimitives';

/**
 * 「今夜所得」 card (layout board 003c_FreeTalkSummary): shown after the farewell line is dismissed
 * (also when he leaves on his own or the candles run out), before returning to the map / night narration.
 */
interface Props {
  session: NonNullable<GameState['freeTalkSession']>;
  config: GameConfig;
  memo?: string;
  onClose: () => void;
}

type DeltaKey = 'trust' | 'special' | 'affection';

function fmt(n: number): string {
  return n > 0 ? `+${n}` : `${n}`;
}

function truncate(text: string, max = 22): string {
  const chars = Array.from(text.trim());
  return chars.length > max ? `${chars.slice(0, max).join('')}……` : chars.join('');
}

export const FreeTalkSummaryCard: React.FC<Props> = ({ session, config, memo, onClose }) => {
  const charMeta = config.portraits.characters[session.charId];
  const charName = charMeta?.name || session.charId;
  const isLI = Boolean(charMeta?.loveInterest);
  const locName = config.locations[session.location]?.name || session.location;
  const burned = Math.max(0, session.maxTurns - session.turnsLeft);
  const keys: DeltaKey[] = isLI ? ['trust', 'special'] : ['affection'];
  const label = (k: DeltaKey) => (k === 'trust' ? '信任' : k === 'special' ? charMeta?.specialName || '专属' : '好感');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Rounds: each NPC reply carrying a delta, paired with the player line just before it.
  const rounds: Array<{ player: string; delta: Record<DeltaKey, number>; weight: number; order: number }> = [];
  session.history.forEach((t: FreeTalkTurn, i) => {
    if (t.speaker !== 'npc' || !t.delta) return;
    const d = { trust: t.delta.trust ?? 0, special: t.delta.special ?? 0, affection: t.delta.affection ?? 0 };
    const weight = keys.reduce((s, k) => s + Math.abs(d[k]), 0);
    if (weight === 0) return;
    let player = '';
    for (let j = i - 1; j >= 0; j--) {
      if (session.history[j].speaker === 'player') {
        player = session.history[j].text;
        break;
      }
      if (session.history[j].speaker === 'npc') break;
    }
    if (!player) return;
    rounds.push({ player, delta: d, weight, order: i });
  });
  const top = [...rounds]
    .sort((a, b) => b.weight - a.weight || a.order - b.order)
    .slice(0, 3)
    .sort((a, b) => a.order - b.order);

  const totals = keys.map((k) => ({ k, v: session.sessionDelta[k] }));
  const nothingChanged = totals.every((t) => t.v === 0);
  const notes = ['./assets/ui/k/k_note_pink.png', './assets/ui/k/k_note_yellow.png'];

  const sectionLabel: React.CSSProperties = {
    fontSize: 13,
    letterSpacing: '0.12em',
    color: '#a07a48',
    marginBottom: 6,
  };

  return (
    <div
      className="modal-animate"
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 80,
        background: 'rgba(18, 10, 12, 0.62)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {/* Board 003c: k_letter at 670×470 (taller than the asset's ratio) → 9-slice so the corner roses stay
          unstretched. Title top 44, notes top 112, rows from top 196 with 96px sides, button 44px from the bottom. */}
      <div
        style={{
          position: 'relative',
          width: 670,
          height: 470,
          maxWidth: '94%',
          borderStyle: 'solid',
          borderColor: 'transparent',
          borderWidth: '100px 120px',
          borderImageSource: 'url("./assets/ui/k/k_letter.png")',
          borderImageSlice: '100 120 100 120 fill',
          borderImageWidth: '100px 120px',
          borderImageRepeat: 'stretch',
          color: '#4A3226',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: '-56px -24px -56px -24px', // content box = 670×470 minus 44px top/bottom, 96px sides
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
            {/* Placeholder title plaque drawn in CSS (Cora 12/07). When the title image is ready
                (planned: ./assets/ui/titles/tt_jinyesuode.png, same family as tt_ye / tt_xiantan),
                swap this block for an <img> of about 220px wide. */}
            <div
              style={{
                position: 'relative',
                padding: '5px 34px 6px',
                borderRadius: 999,
                background: 'linear-gradient(180deg, #F9EEE6 0%, #EFD3CF 100%)',
                border: '1.5px solid #B8924F',
                boxShadow: 'inset 0 0 0 3px rgba(249, 238, 230, 0.9), inset 0 0 0 4px rgba(184, 146, 79, 0.55), 0 3px 8px rgba(74, 50, 38, 0.18)',
                fontSize: 21,
                fontWeight: 700,
                letterSpacing: '0.3em',
                color: '#4A3226',
                fontFamily: "'Noto Serif SC', 'Songti SC', serif",
                whiteSpace: 'nowrap',
              }}
            >
              <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 12, color: '#B8924F', letterSpacing: 0 }}>❦</span>
              <span style={{ paddingLeft: '0.3em' }}>今夜所得</span>
              <span style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%) scaleX(-1)', fontSize: 12, color: '#B8924F', letterSpacing: 0 }}>❦</span>
            </div>
            <div style={{ fontSize: 12.5, color: '#8C7466', marginTop: 8, letterSpacing: '0.06em' }}>
              {locName} · 与{charName} · 烧了 {burned} 支蜡烛
            </div>

            {!nothingChanged ? (
              <div style={{ display: 'flex', gap: 22, marginTop: 14 }}>
                {totals.map((t, i) => (
                  <div
                    key={t.k}
                    style={{
                      width: 132,
                      height: 62,
                      backgroundImage: `url("${notes[i % 2]}")`,
                      backgroundSize: '100% 100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      paddingTop: 6,
                      color: t.v < 0 ? '#8C8279' : '#4A3226',
                      transform: i % 2 ? 'rotate(1.5deg)' : 'rotate(-1.5deg)',
                    }}
                  >
                    <span style={{ fontSize: 13 }}>{label(t.k)}</span>
                    <span style={{ fontSize: 18, fontWeight: 700 }}>{fmt(t.v)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ marginTop: 18, fontSize: 15, color: '#6E5446', fontStyle: 'italic' }}>今夜什么也没改变</div>
            )}

            <div style={{ width: '100%', marginTop: 20, flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {top.length > 0 && (
                <div>
                  <div style={sectionLabel}>这几句起了作用</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {top.map((r) => (
                      <div key={r.order} style={{ display: 'flex', alignItems: 'baseline', gap: 12, fontSize: 13.5 }}>
                        <span style={{ flex: 1, minWidth: 0, color: '#4A3226', whiteSpace: 'nowrap', overflow: 'hidden' }}>
                          {/^[（(]/.test(r.player.trim()) ? truncate(r.player) : `「${truncate(r.player)}」`}
                        </span>
                        <span style={{ flex: 'none', display: 'flex', gap: 10, fontWeight: 700 }}>
                          {keys
                            .filter((k) => r.delta[k] !== 0)
                            .map((k) => (
                              <span key={k} style={{ color: r.delta[k] < 0 ? '#9A918A' : '#8E4A57' }}>
                                {label(k)} {fmt(r.delta[k])}
                              </span>
                            ))}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {memo && (
                <div>
                  <div style={sectionLabel}>回忆簿新添一页</div>
                  <div style={{ fontSize: 13.5, color: '#6E5446', fontStyle: 'italic', lineHeight: 1.6 }}>「{memo}」</div>
                </div>
              )}
            </div>

            <KButton variant="long-pink" minWidthPx={220} heightPx={46} style={{ fontSize: 16, letterSpacing: '0.3em', flex: 'none' }} onClick={onClose}>
              回到夜里
            </KButton>
        </div>
      </div>
    </div>
  );
};
