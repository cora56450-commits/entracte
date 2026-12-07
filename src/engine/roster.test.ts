import { describe, expect, it } from 'vitest';
import { getPresentCharactersForSlot } from './interpreter';
import { LocationId } from '../types/game';

// Open locations per day as written in the act-1 scripts ([map open=...]).
const BASE: LocationId[] = ['aunt_apartment', 'backstage', 'theatre', 'gallery'];
const OPEN_BY_DAY: Record<number, LocationId[]> = {
  1: ['aunt_apartment', 'backstage'],
  2: BASE,
  3: BASE,
  4: [...BASE, 'card_room'],
  5: [...BASE, 'card_room'],
  6: [...BASE, 'card_room'],
  7: [...BASE, 'card_room', 'hall_of_mirrors'],
  8: [...BASE, 'card_room', 'hall_of_mirrors'],
};

describe('who is where (测试记录3 · 二-2)', () => {
  it('nobody stands in two places in the same slot, days 1–8 morning and night', () => {
    const lines: string[] = [];
    for (let day = 1; day <= 8; day++) {
      for (const slot of ['morning', 'night'] as const) {
        const map = getPresentCharactersForSlot(day, slot, OPEN_BY_DAY[day]);
        const everyone = Object.values(map).flat();
        expect(new Set(everyone).size, `day ${day} ${slot}: ${JSON.stringify(map)}`).toBe(everyone.length);
        lines.push(`第${day}天 ${slot === 'morning' ? '晨' : '夜'}  ` + Object.entries(map).map(([l, c]) => `${l}=${c.join('/') || '—'}`).join('  '));
      }
    }
    if ((globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.PRINT_ROSTER) console.log(lines.join('\n'));
  });
});
