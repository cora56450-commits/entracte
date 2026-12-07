import React, { useEffect } from 'react';
import { GameConfig, GameState } from '../types/game';
import { KProportionalFrame } from './ui/RococoPrimitives';

/**
 * B5 (测试记录2): the first time a term shows up, someone from the troupe says in one line what it is for.
 * Seen terms are remembered per browser, not per save.
 */
export const SEEN_TERMS_KEY = 'entracte_seen_terms_v1';

export function loadSeenTerms(): Set<string> {
  try {
    const raw = localStorage.getItem(SEEN_TERMS_KEY);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

export function saveSeenTerms(seen: Set<string>): void {
  try {
    localStorage.setItem(SEEN_TERMS_KEY, JSON.stringify([...seen]));
  } catch {
    /* storage full or blocked: the card simply shows again next time */
  }
}

interface TermEntry {
  by: string;
  lines: string[];
}

export function termEntry(key: string, state: GameState, config: GameConfig): TermEntry | null {
  const aunt = config.portraits.characters.aunt_boirose?.name || '姑母';
  const ninon = config.portraits.characters.ninon?.name || '妮农';
  const hortense = config.portraits.characters.hortense?.name || '奥尔唐丝';
  switch (key) {
    case 'topbar':
      return {
        by: `${aunt}压低声音`,
        lines: [
          '「顶上那几样，你给我记牢了。',
          '掌声定首演那晚你站第几排——前排的姑娘才有人记得名字。',
          '才艺是真功夫；体力见了底，就只能歇着；',
          `钱袋里出裙子和杏仁糖。德·${state.profile.familyName}家的脸面，全在这几样上。」`,
        ],
      };
    case 'rel_lucien':
      return {
        by: `${ninon}凑过来小声说`,
        lines: ['「信任，是公爵大人肯不肯对您说实话。', '素颜嘛……是他肯不肯在您面前卸下那层粉。他的真脸，剧团里谁都没见过呢。」'],
      };
    case 'rel_octave':
      return {
        by: `${ninon}凑过来小声说`,
        lines: ['「信任，是大师肯不肯对您说实话。', '刺，是他肯不肯当面挑您的错——他越刺您，越是把您当回事。对外行，他只会客客气气的。」'],
      };
    case 'rel_guy':
      return {
        by: `${ninon}凑过来小声说`,
        lines: ['「信任，是火枪手先生肯不肯对您说实话。', '合拍，是他的步子和您对不对得上——跳舞是，别的事也是。」'],
      };
    case 'rel_affection':
      return {
        by: `${ninon}凑过来小声说`,
        lines: ['「好感，就是人家记不记得您的好。', '剧团里的人情比台词还难背，可有人肯替您说一句话的时候，您就知道它管什么用了。」'],
      };
    case 'wardrobe':
      return {
        by: `${hortense}用扇子点了点衣橱`,
        lines: ['「我的小朋友，「已穿几次」可是有人数着的。', `同一件裙子在夜里穿上${'零一二三四五六七八九十'[config.limits.wardrobeRepeatLimit] || config.limits.wardrobeRepeatLimit}回，宫里就有人编顺口溜，掌声也要掉的。隔几晚换个样子吧。」`],
      };
    default:
      return null;
  }
}

export const TermHintCard: React.FC<{ entry: TermEntry; onDismiss: () => void }> = ({ entry, onDismiss }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        onDismiss();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onDismiss]);

  return (
    <div
      onClick={onDismiss}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 90,
        background: 'rgba(18, 10, 12, 0.45)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
      }}
    >
      <div className="modal-animate" style={{ width: 'min(600px, 74%)', filter: 'drop-shadow(0 14px 30px rgba(0,0,0,0.5))' }}>
        <KProportionalFrame
          kind="letter2"
          style={{ width: '100%' }}
          paddingOverride="12% 13% 10% 13%"
          contentClassName="flex flex-col items-center justify-center text-center"
        >
          <div style={{ fontSize: 12.5, color: '#a07a48', letterSpacing: '0.12em', marginBottom: 8 }}>{entry.by}</div>
          <div style={{ fontSize: 14.5, lineHeight: 1.75, color: '#4A3226' }}>
            {entry.lines.map((l, i) => (
              <div key={i}>{l}</div>
            ))}
          </div>
          <div style={{ fontSize: 11.5, color: '#8E4A57', marginTop: 10 }}>点击继续 ▸</div>
        </KProportionalFrame>
      </div>
    </div>
  );
};
