import { GameState, ScriptNode } from '../types/game';
import { evaluateCondition } from './conditionEval';

/**
 * The day scripts award clap after a minigame in their own [if minigame.grade…] branches
 * (e.g. the prologue improv gives +5 for 妙). The result card should show that number,
 * not the generic config value. Walks forward from the node after the minigame, finds the
 * first if-chain on minigame.*, picks the branch this grade lands in and sums its clap stats.
 * Returns undefined when the script uses {minigame.clap} itself or has no such branch.
 */
export function scriptedClapFor(nodes: ScriptNode[], startIp: number, state: GameState, grade: string): number | undefined {
  const probe: GameState = { ...state, lastMinigame: { ...state.lastMinigame, grade: grade as never } };
  let i = startIp;
  let scanDepth = 0;
  // find the if-chain that reads the minigame result
  while (i < nodes.length) {
    const n = nodes[i];
    if (n.type === 'if' && n.condition.includes('minigame.')) break;
    if (n.type === 'if') scanDepth++;
    else if (n.type === 'endif' && scanDepth > 0) scanDepth--;
    else if (scanDepth === 0 && (n.type === 'elif' || n.type === 'else')) {
      // the minigame sat inside a branch (e.g. the premiere accident): skip the sibling branches
      let d = 0;
      let j = i + 1;
      for (; j < nodes.length; j++) {
        const m = nodes[j];
        if (m.type === 'if') d++;
        else if (m.type === 'endif') {
          if (d === 0) break;
          d--;
        }
      }
      i = j + 1;
      continue;
    }
    if (
      n.type === 'minigame' ||
      n.type === 'minigame_chain' ||
      n.type === 'minigame_chain_resume' ||
      n.type === 'choice' ||
      n.type === 'map' ||
      n.type === 'free_talk' ||
      n.type === 'jump'
    ) {
      return undefined;
    }
    if (n.type === 'stat' && n.expressions.some((e) => /^clap/.test(e.trim()))) return undefined;
    i++;
  }
  if (i >= nodes.length) return undefined;

  // locate the branch taken for this grade
  let branchStart = -1;
  let depth = 0;
  for (let j = i; j < nodes.length; j++) {
    const n = nodes[j];
    if (j === i) {
      if (n.type === 'if' && evaluateCondition(n.condition, probe)) {
        branchStart = j + 1;
        break;
      }
      continue;
    }
    if (n.type === 'if') depth++;
    else if (n.type === 'endif') {
      if (depth === 0) break;
      depth--;
    } else if (depth === 0 && n.type === 'elif' && evaluateCondition(n.condition, probe)) {
      branchStart = j + 1;
      break;
    } else if (depth === 0 && n.type === 'else') {
      branchStart = j + 1;
      break;
    }
  }
  if (branchStart < 0) return 0;

  let total = 0;
  depth = 0;
  for (let j = branchStart; j < nodes.length; j++) {
    const n = nodes[j];
    if (n.type === 'if') depth++;
    else if (n.type === 'endif') {
      if (depth === 0) break;
      depth--;
    } else if (depth === 0 && (n.type === 'elif' || n.type === 'else')) break;
    else if (depth === 0 && n.type === 'stat') {
      for (const e of n.expressions) {
        const m = e.replace(/\s/g, '').match(/^clap([+-])(.+)$/);
        if (!m) continue;
        const num = Number(m[2]);
        if (!Number.isFinite(num)) return undefined; // {minigame.clap} etc.
        total += m[1] === '-' ? -num : num;
      }
    }
  }
  return total;
}
