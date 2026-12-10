// @ts-check
// Plain-language summary of a preview or a resolution (spec 5.3).
import { getMoveDef } from './moves.js';
import { ENEMIES } from '../data/enemies.act1.js';

/** @param {import('./types.js').BattleState} s @param {'player'|'enemy'} id */
function nameOf(s, id) {
  if (id === 'player') return 'You';
  const f = s.fighters.find((x) => x.id === id);
  return f && ENEMIES[f.defId] ? ENEMIES[f.defId].name : 'Foe';
}

/** @param {import('./types.js').BattleState} s @param {string} id @param {string|undefined} moveId */
function moveName(s, id, moveId) {
  const f = s.fighters.find((x) => x.id === id);
  const def = f && moveId ? getMoveDef(f, moveId) : null;
  return def ? def.name : 'attack';
}

/**
 * @param {import('./types.js').BattleState} s the state before the run (names only)
 * @param {{events: import('./sim.js').BattleEvent[], haltReason: string, advantage: number|null, startTick?: number}} run
 * @returns {string}
 */
export function summarize(s, run) {
  /** @type {string[]} */
  const out = [];
  const base = run.startTick || 0;
  for (const e0 of run.events) {
    const e = { ...e0, tick: e0.tick - base };
    const a = e.attacker ? nameOf(s, /** @type {any} */ (e.attacker)) : '';
    const d = e.defender ? nameOf(s, /** @type {any} */ (e.defender)) : '';
    const mine = e.attacker === 'player';
    const mv = moveName(s, e.attacker || 'player', e.moveId);
    const your = (/** @type {string} */ who) => (who === 'You' ? 'Your' : `${who}'s`);
    switch (e.type) {
      case 'hit': out.push(`${your(a)} ${mv} hits on tick ${e.tick} for ${e.damage}.`); break;
      case 'armor': out.push(`${your(d)} armor absorbs ${your(a)} ${mv}: ${e.damage} damage, no stun.`); break;
      case 'block': out.push(`${d} block${d === 'You' ? '' : 's'} ${your(a)} ${mv} (guard -${e.guardDamage}).`); break;
      case 'guardBreak': out.push(`${your(d)} guard breaks on tick ${e.tick}!`); break;
      case 'parry': out.push(`${d} parr${d === 'You' ? 'y' : 'ies'} ${your(a)} ${mv}; ${a} ${a === 'You' ? 'are' : 'is'} stunned.`); break;
      case 'wallSplat': out.push('Wall splat!'); break;
      case 'ringOut': out.push('RING-OUT!'); break;
      case 'pitFall': out.push('Falls in a pit!'); break;
      case 'wallBreak': out.push('The wall breaks!'); break;
      case 'knockdown': out.push(`${d} ${d === 'You' ? 'are' : 'is'} knocked down.`); break;
      case 'tech': out.push('The grabs tech: both pushed apart.'); break;
      case 'whiffStun': out.push(`${your(d)} ${mv} whiffs and ${d === 'You' ? 'leave you' : 'leaves it'} stunned.`); break;
      case 'ko': out.push(`${d} ${d === 'You' ? 'are' : 'is'} KO'd.`); break;
      default: break;
    }
    void mine;
  }
  if (out.length === 0) out.push('Nothing connects.');
  if (run.haltReason === 'horizon') out.push('The enemy chooses here.');
  else if (run.advantage !== null && run.haltReason === 'playerDecision') out.push(`You are ${run.advantage > 0 ? '+' : run.advantage < 0 ? '−' : '±'}${Math.abs(run.advantage)}.`);
  return out.join(' ');
}
