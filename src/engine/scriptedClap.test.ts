import { describe, expect, it } from 'vitest';
import { getAct1Days } from '../data/scriptLoader';
import { createInitialGameState } from './interpreter';
import { scriptedClapFor } from './scriptedClap';
import { DEFAULT_CONFIG as defaultConfig } from '../data/defaultConfig';

function after(dayIdx: number, kind: string, event?: string) {
  const days = getAct1Days();
  const day = days[dayIdx];
  const ip = day.nodes.findIndex(
    (n) => n.type === 'minigame' && n.kind === kind && (!event || n.params.event === event)
  );
  expect(ip).toBeGreaterThanOrEqual(0);
  return { nodes: day.nodes, ip: ip + 1, state: createInitialGameState(defaultConfig, days[1]) };
}

describe('scripted clap on the result card (测试记录6 · 7-1)', () => {
  it('prologue improv: 妙 +5, 可 +2', () => {
    const { nodes, ip, state } = after(1, 'improv', '序章_公爵抛词');
    expect(scriptedClapFor(nodes, ip, state, '妙')).toBe(5);
    expect(scriptedClapFor(nodes, ip, state, '可')).toBe(2);
  });
  it('day 2 dance: S +3, B +1, C -1', () => {
    const { nodes, ip, state } = after(2, 'dance');
    expect(scriptedClapFor(nodes, ip, state, 'S')).toBe(3);
    expect(scriptedClapFor(nodes, ip, state, 'B')).toBe(1);
    expect(scriptedClapFor(nodes, ip, state, 'C')).toBe(-1);
  });
  it('day 2 lines uses {minigame.clap}: no override', () => {
    const { nodes, ip, state } = after(2, 'lines');
    expect(scriptedClapFor(nodes, ip, state, 'A')).toBeUndefined();
  });
  it('premiere accident (inside a branch): 妙 +10, 砸 +1', () => {
    const { nodes, ip, state } = after(9, 'improv', '替仙女解围');
    expect(scriptedClapFor(nodes, ip, state, '妙')).toBe(10);
    expect(scriptedClapFor(nodes, ip, state, '砸')).toBe(1);
  });
});
