import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from '../data/defaultConfig';
import { getAct1Days } from '../data/scriptLoader';
import { advanceScript, createInitialGameState, dismissIntroCard } from './interpreter';
import { GameState } from '../types/game';

/** Something on screen lets the player continue (line, choice, card, form, minigame, map, talk). */
function hasWayForward(s: GameState): boolean {
  return Boolean(
    s.recentLine ||
      s.sceneTitle ||
      s.skipNote ||
      s.pendingChoice ||
      s.pendingIntroCards.length > 0 ||
      s.pendingRegister ||
      s.pendingNote ||
      s.pendingPlaybill ||
      s.pendingQuiz ||
      s.pendingMinigame ||
      s.pendingRumor ||
      s.pendingLetter ||
      s.pendingLetterReply ||
      s.pendingMatchmaker ||
      s.activeSlot ||
      s.freeTalkChoice ||
      s.freeTalkSession ||
      s.screen !== 'playing'
  );
}

describe('intro cards (测试记录1 二-1)', () => {
  it('resumes the script after the last queued card closes, through day 1', () => {
    const days = getAct1Days();
    const config = DEFAULT_CONFIG;
    let s = advanceScript(createInitialGameState(config, days[1]), days, config);
    const shown: string[] = [];
    let hortenseLineAfterCard = false;

    for (let step = 0; step < 2000 && s.dayIndex === 1; step++) {
      if (s.pendingIntroCards.length > 0) {
        const id = s.pendingIntroCards[0];
        shown.push(id);
        s = dismissIntroCard(s, days, config);
        if (s.pendingIntroCards.length === 0) {
          expect(hasWayForward(s), `stuck after closing ${id}`).toBe(true);
          if (id === 'hortense') hortenseLineAfterCard = s.recentLine?.speaker === '奥尔唐丝';
        }
        continue;
      }
      if (s.pendingRegister) {
        s = advanceScript({ ...s, pendingRegister: null }, days, config);
        continue;
      }
      if (s.pendingChoice) {
        const opt = s.pendingChoice[0];
        const target = days[s.dayIndex]?.labels[opt.target];
        s = advanceScript({ ...s, pendingChoice: null, ip: target ?? s.ip }, days, config);
        continue;
      }
      if (s.pendingMinigame) {
        // Result handling is out of scope here; just move past it as the result screen would.
        s = advanceScript({ ...s, pendingMinigame: null }, days, config);
        continue;
      }
      if (s.pendingNote || s.pendingPlaybill || s.pendingLetter) {
        s = advanceScript({ ...s, pendingNote: null, pendingPlaybill: null, pendingLetter: null }, days, config);
        continue;
      }
      if (s.recentLine || s.sceneTitle || s.skipNote) {
        s = advanceScript(s, days, config);
        continue;
      }
      break; // map / talk: beyond what this test drives
    }

    expect(shown.slice(0, 4)).toEqual(['aunt_boirose', 'lucien', 'octave', 'guy']);
    expect(shown).toContain('hortense');
    expect(hortenseLineAfterCard).toBe(true);
  });
});
