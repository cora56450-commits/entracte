import { describe, expect, it } from 'vitest';
import { getAct1Days, getAct1Fallback } from '../data/scriptLoader';

describe('improv fallbacks (测试记录5 · 二-1)', () => {
  it('every improv event in the scripts has three written fallback options', () => {
    const days = getAct1Days();
    const fb = getAct1Fallback();
    const events: string[] = [];
    Object.values(days).forEach((day) =>
      day.nodes.forEach((n) => {
        if (n.type === 'minigame' && n.kind === 'improv') events.push(n.params.event || '');
      })
    );
    expect(events.length).toBe(7);
    events.forEach((ev) => {
      expect(ev, 'event param').toBeTruthy();
      expect(fb.improvFallbacks[ev]?.options.length, ev).toBe(3);
    });
  });
});
