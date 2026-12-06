import { describe, expect, it } from 'vitest';
import { getDecodedHiddenLayers } from '../data/hiddenLayers';
import { buildFreeTalkSystemPrompt, drawTopicsForTalk } from '../data/prompts';
import { DEFAULT_CONFIG } from '../data/defaultConfig';
import { createInitialGameState } from './interpreter';
import { getAct1Days } from '../data/scriptLoader';

describe('Prompt builder, topic pool & hidden layer protection', () => {
  it('omits hidden layer secrets unless unlocked', () => {
    const days = getAct1Days();
    const state = createInitialGameState(DEFAULT_CONFIG, days[1]);

    const topics = drawTopicsForTalk('lucien', state);
    expect(topics.length).toBe(3);

    const lockedPrompt = buildFreeTalkSystemPrompt(
      'lucien',
      'backstage',
      8,
      topics.map((t) => t.label),
      state,
      DEFAULT_CONFIG
    );
    expect(lockedPrompt).not.toContain('眼镜盒藏在抽屉里');
    expect(lockedPrompt).toContain('此人有不愿说的事，绝不主动提起');
    expect(lockedPrompt).toContain('一个小本子');

    state.unlockedLayers.lucien = ['layer1'];
    const unlockedPrompt = buildFreeTalkSystemPrompt(
      'lucien',
      'backstage',
      8,
      topics.map((t) => t.label),
      state,
      DEFAULT_CONFIG
    );
    expect(unlockedPrompt).toContain('眼镜盒藏在抽屉里');
  });

  it('decodes obfuscated layers accurately', () => {
    const layers = getDecodedHiddenLayers('octave', ['layer3']);
    expect(layers[0]).toContain('新桥的蟋蟀');
  });
});
