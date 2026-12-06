import { describe, expect, it } from 'vitest';
import { getAct1Days, getAct1Fallback, getIntroCards } from '../data/scriptLoader';
import { DEFAULT_CONFIG } from '../data/defaultConfig';
import { advanceScript, createInitialGameState } from './interpreter';
import { applyStatExpression, evaluateCondition } from './conditionEval';

describe('Act 1 updated script parser & engine', () => {
  it('parses all 9 updated days, intro_cards.json, and fallback blocks', () => {
    const days = getAct1Days();
    expect(Object.keys(days).length).toBe(9);
    const introCards = getIntroCards();
    expect(Object.keys(introCards).length).toBe(8);

    for (let d = 1; d <= 9; d++) {
      const day = days[d];
      expect(day).toBeDefined();
      for (const node of day.nodes) {
        if (node.type === 'note' && node.text.startsWith('UNKNOWN:')) {
          throw new Error(`Day ${d} has unknown directive: ${node.text}`);
        }
        if (node.type === 'jump') {
          expect(day.labels[node.target], `Missing jump target ${node.target} in day ${d}`).toBeDefined();
        }
        if (node.type === 'jump_by_highest_special') {
          for (const t of node.targets) {
            expect(day.labels[t], `Missing special jump target ${t} in day ${d}`).toBeDefined();
          }
        }
        if (node.type === 'choice') {
          for (const opt of node.options) {
            expect(day.labels[opt.target], `Missing choice target ${opt.target} in day ${d}`).toBeDefined();
          }
        }
        if (node.type === 'event_on_map') {
          expect(day.labels[node.target], `Missing map event target ${node.target} in day ${d}`).toBeDefined();
        }
      }
    }

    const fb = getAct1Fallback();
    expect(Object.keys(fb.improvFallbacks).length).toBe(7);
    expect(fb.rumorPool.length).toBe(6);
  });

  it('triggers intro cards and walks all 4 talents cleanly to demo_end', () => {
    const days = getAct1Days();
    const talents = ['金嗓子', '过目不忘', '天生舞步', '厚脸皮'] as const;

    for (const talent of talents) {
      let state = createInitialGameState(DEFAULT_CONFIG, days[1]);
      state.profile.talent = talent;
      let safety = 0;
      let introCardsShown = 0;

      while (safety++ < 3000 && state.screen === 'playing') {
        if (state.pendingIntroCards.length > 0) {
          introCardsShown++;
          const remaining = state.pendingIntroCards.slice(1);
          if (remaining.length > 0) {
            state = { ...state, pendingIntroCards: remaining };
          } else {
            state = advanceScript({ ...state, pendingIntroCards: [] }, days, DEFAULT_CONFIG);
          }
          continue;
        }

        if (state.pendingChoice) {
          const opt = state.pendingChoice[0];
          let nextState: typeof state = { ...state, pendingChoice: null };
          for (const eff of opt.effects || []) {
            nextState = applyStatExpression(eff, nextState, DEFAULT_CONFIG);
          }
          nextState.ip = days[nextState.dayIndex].labels[opt.target];
          state = advanceScript(nextState, days, DEFAULT_CONFIG);
        } else if (state.pendingRegister) {
          state = advanceScript({ ...state, pendingRegister: null }, days, DEFAULT_CONFIG);
        } else if (state.pendingNote) {
          state = advanceScript({ ...state, pendingNote: null }, days, DEFAULT_CONFIG);
        } else if (state.pendingPlaybill) {
          state = advanceScript({ ...state, pendingPlaybill: null }, days, DEFAULT_CONFIG);
        } else if (state.pendingQuiz) {
          state = advanceScript({ ...state, pendingQuiz: null, lastQuizCorrect: 3 }, days, DEFAULT_CONFIG);
        } else if (state.pendingMinigame) {
          const isImprov = state.pendingMinigame.kind === 'improv';
          const grade = isImprov ? '妙' : 'A';
          const clap = isImprov ? 3 : 2;
          let nextState: typeof state = {
            ...state,
            pendingMinigame: null,
            lastMinigame: { grade, clap, win: true },
          };
          if (nextState.chainState) {
            const ch = { ...nextState.chainState };
            ch.totalClap += clap;
            ch.currentIndex += 1;
            if (ch.accidentRandom && !ch.accidentTriggered && ch.currentIndex === 2 && ch.accidents.length > 0) {
              ch.accidentTriggered = true;
              nextState.vars = { ...nextState.vars, accident: ch.accidents[0].id };
              nextState.chainState = ch;
              nextState.ip = days[nextState.dayIndex].labels['首演_事故'];
            } else if (ch.currentIndex < ch.parts.length) {
              nextState.chainState = ch;
              nextState.pendingMinigame = {
                kind: ch.parts[ch.currentIndex],
                params: { level: '1', chain: ch.id },
                difficulty: ch.difficulty,
              };
            } else {
              nextState.lastChainClap = ch.totalClap;
              nextState.chainState = null;
            }
          }
          state = nextState.pendingMinigame ? nextState : advanceScript(nextState, days, DEFAULT_CONFIG);
        } else if (state.pendingRumor) {
          state = advanceScript({ ...state, pendingRumor: null }, days, DEFAULT_CONFIG);
        } else if (state.pendingLetter) {
          state = advanceScript({ ...state, pendingLetter: null }, days, DEFAULT_CONFIG);
        } else if (state.pendingLetterReply) {
          state = advanceScript({ ...state, pendingLetterReply: null }, days, DEFAULT_CONFIG);
        } else if (state.pendingMatchmaker) {
          state = advanceScript({ ...state, pendingMatchmaker: null }, days, DEFAULT_CONFIG);
        } else if (state.pendingPremiereResult) {
          state = advanceScript({ ...state, pendingPremiereResult: null }, days, DEFAULT_CONFIG);
        } else if (state.freeTalkChoice) {
          state = advanceScript(
            { ...state, freeTalkChoice: null, ip: state.freeTalkChoice.resumeIp },
            days,
            DEFAULT_CONFIG
          );
        } else if (state.freeTalkSession) {
          state = advanceScript(
            { ...state, freeTalkSession: null, ip: state.freeTalkSession.resumeIp },
            days,
            DEFAULT_CONFIG
          );
        } else if (state.activeSlot) {
          const firstEv = Object.entries(state.activeSlot.mapEvents)[0];
          if (firstEv) {
            const [loc, ev] = firstEv;
            const key = `${state.dayIndex}:${loc}:${ev.target}`;
            state = advanceScript(
              {
                ...state,
                activeSlot: null,
                showScheduleHub: false,
                triggeredOnceEvents: [...state.triggeredOnceEvents, key],
                visitedLocationsEver: [...state.visitedLocationsEver, loc],
                ip: days[state.dayIndex].labels[ev.target],
              },
              days,
              DEFAULT_CONFIG
            );
          } else {
            state = advanceScript(
              { ...state, activeSlot: null, showScheduleHub: false, ip: state.activeSlot.resumeIp },
              days,
              DEFAULT_CONFIG
            );
          }
        } else {
          state = advanceScript(state, days, DEFAULT_CONFIG);
        }
      }

      expect(state.screen, `Talent ${talent} failed to finish`).toBe('demo_end');
      expect(introCardsShown).toBeGreaterThanOrEqual(7);
      expect(state.endingPlaybillLines).toBeDefined();
      expect(state.endingPlaybillLines?.length).toBe(4);
      expect(state.endingPlaybillLines?.[1]).toContain('错认的侍女');
    }
  });

  it('evaluates conditions properly', () => {
    const days = getAct1Days();
    const state = createInitialGameState(DEFAULT_CONFIG, days[1]);
    state.lastMinigame = { grade: 'S', clap: 3 };
    expect(evaluateCondition('minigame.grade>=A', state)).toBe(true);
    state.flags.guy_sixth_beat = true;
    expect(evaluateCondition('guy_sixth_beat', state)).toBe(true);
  });

  it('tracks unique lineKey and choiceKey metadata for skip & history', () => {
    const days = getAct1Days();
    let state = createInitialGameState(DEFAULT_CONFIG, days[1]);
    let seenLineKey: string | undefined;
    let seenChoiceKey: string | undefined;
    let steps = 0;
    while (steps++ < 250 && (!seenLineKey || !seenChoiceKey)) {
      if (state.recentLine?.lineKey) seenLineKey = state.recentLine.lineKey;
      if (state.pendingChoice?.length) {
        seenChoiceKey = state.pendingChoice[0].choiceKey;
        const opt = state.pendingChoice[0];
        state = {
          ...state,
          pendingChoice: null,
          ip: days[state.dayIndex].labels[opt.target] ?? state.ip,
        };
      } else if (state.pendingRegister) {
        state = { ...state, pendingRegister: null };
      } else if (state.pendingIntroCards.length > 0) {
        state = { ...state, pendingIntroCards: [] };
      }
      state = advanceScript(state, days, DEFAULT_CONFIG);
    }
    expect(seenLineKey).toMatch(/^day01_.*:\d+$/);
    expect(seenChoiceKey).toMatch(/^day01_.*:.*:\d+$/);
  });
});
