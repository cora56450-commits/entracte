import { describe, expect, it } from 'vitest';
import { getAct1Days } from '../data/scriptLoader';
import { DEFAULT_CONFIG } from '../data/defaultConfig';
import { advanceScript, createInitialGameState } from './interpreter';

describe('quiz choices (测试记录3 · 三-6)', () => {
  it('the day-2 fan quiz choice has no choiceKey, so it is never marked 「选过 ✓」', () => {
    const days = getAct1Days();
    const day = days[2];
    const quizIp = day.nodes.findIndex((n) => n.type === 'fan_quiz');
    const choiceIp = day.nodes.findIndex((n, i) => i > quizIp && n.type === 'choice');
    expect(quizIp).toBeGreaterThan(-1);
    const state = createInitialGameState(DEFAULT_CONFIG, day);
    const next = advanceScript({ ...state, dayIndex: 2, ip: choiceIp }, days, DEFAULT_CONFIG);
    expect(next.pendingChoice?.length).toBe(3);
    expect(next.pendingChoice?.every((o) => o.choiceKey === undefined)).toBe(true);

    // an ordinary choice still gets its key
    const otherIp = day.nodes.findIndex((n, i) => n.type === 'choice' && i !== choiceIp);
    const other = advanceScript({ ...state, dayIndex: 2, ip: otherIp }, days, DEFAULT_CONFIG);
    expect(other.pendingChoice?.[0].choiceKey).toBeTruthy();
  });
});
