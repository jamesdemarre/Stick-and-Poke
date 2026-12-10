// @ts-check
// The Rogue's class hooks (spec 9.7, 9.8): two Fortune Dice and the Duskcloak. Called from the sim; they do nothing unless the
// fighter has `classData.dice`. Pure: dice rolls draw from the seeded RNG in the state.
import { nextInt } from './rng.js';

/** @typedef {import('./types.js').BattleState} BattleState */
/** @typedef {import('./types.js').FighterState} FighterState */

/** Roll one die (never 1 with the Weighted Die charm). @param {BattleState} s @param {FighterState} f */
function roll(s, f) {
  const lo = (f.charms || []).includes('weightedDie') ? 2 : 1;
  return lo + nextInt(s.rng, 7 - lo);
}

/** Set up a Rogue's dice at the start of a fight. @param {BattleState} s @param {FighterState} f */
export function setupDice(s, f) {
  const loaded = (f.charms || []).includes('loadedPair');
  f.classData.dice = loaded ? [6, 5] : [roll(s, f), roll(s, f)];
  f.classData.cloak = 0;
  f.classData.pending = null;
}

/** @param {number[]} dice @param {string} use @param {number} [pick] @returns {number} */
export function diceValue(dice, use, pick = 0) {
  if (use === 'high') return Math.max(...dice);
  if (use === 'low') return Math.min(...dice);
  if (use === 'sum') return dice[0] + dice[1];
  return dice[pick] || 1;
}

/** The dice indexes a move uses (so they are rerolled when it finishes). @param {number[]} dice @param {string} use @param {number} [pick] */
function usedIndexes(dice, use, pick = 0) {
  if (use === 'high') return [dice[0] >= dice[1] ? 0 : 1];
  if (use === 'low') return [dice[0] <= dice[1] ? 0 : 1];
  if (use === 'sum') return [0, 1];
  return [pick];
}

/**
 * Put the current dice into a move: its damage or its distance. Called from getMoveDef, so previews, intent panels and the
 * real fight all see the same numbers.
 * @param {any} def @param {FighterState} f
 */
export function applyDice(def, f) {
  const cd = f.classData || {};
  if (def.reroll && (f.charms || []).includes('grifterRing')) def = { ...def, cost: 0, text: def.text + ' (free with the Grifter Ring)' };
  const spec = def.dice;
  if (!spec || !Array.isArray(cd.dice)) return def;
  const v = diceValue(cd.dice, spec.use);
  if (spec.as === 'cells') return { ...def, motion: Array.from({ length: v }, () => 1), recovery: Math.max(1, v), text: `${def.text} (now: ${v})` };
  const dmg = Math.max(1, Math.ceil(v / (spec.div || 1)) + (spec.add || 0));
  return { ...def, hit: def.hit ? { ...def.hit, damage: dmg } : def.hit, text: `${def.text} (now: ${dmg})` };
}

/** Why the dice forbid a move, or null. @param {FighterState} f @param {any} def */
export function blocker(f, def) {
  const need = def.requiresDie;
  const dice = f.classData && f.classData.dice;
  if (!need || !Array.isArray(dice)) return null;
  const ok = dice.some((/** @type {number} */ d) => (need.eq !== undefined ? d === need.eq : d >= need.min));
  return ok ? null : need.eq !== undefined ? `needs a die showing ${need.eq}` : `needs a die showing ${need.min} or more`;
}

/** A move starts: remember which dice it uses, apply Palm Trick / Reroll / the cloak. @param {BattleState} s @param {FighterState} f @param {any} ex @param {any[]} events */
export function onMoveStart(s, f, ex, events) {
  const cd = f.classData;
  if (!Array.isArray(cd.dice)) return;
  const pick = Number(f.action && f.action.params && f.action.params.die) || 0;
  if (ex.cloak) { cd.cloak = ex.cloak; events.push({ type: 'cloak', tick: s.tick, fighter: f.id }); }
  if (ex.flipDie) { cd.dice[pick] = 7 - cd.dice[pick]; events.push({ type: 'dice', tick: s.tick, fighter: f.id }); }
  if (ex.reroll) { cd.dice[pick] = roll(s, f); events.push({ type: 'dice', tick: s.tick, fighter: f.id }); }
  if (ex.dice) cd.pending = usedIndexes(cd.dice, ex.dice.use);
}

/** End of a tick: dice a finished move used are rerolled; the cloak runs down. @param {BattleState} s @param {FighterState} f @param {any[]} events */
export function tick(s, f, events) {
  const cd = f.classData;
  if (!Array.isArray(cd.dice)) return;
  if (cd.cloak > 0) cd.cloak -= 1;
  if (cd.pending && !f.action) {
    for (const i of cd.pending) cd.dice[i] = roll(s, f);
    cd.pending = null;
    events.push({ type: 'dice', tick: s.tick, fighter: f.id });
  }
}

/** Does the Duskcloak let this blow pass through? (Grabs still catch her.) @param {BattleState} s @param {FighterState} attacker @param {FighterState} defender @param {{height: string}} hit @param {any[]} events */
export function dodges(s, attacker, defender, hit, events) {
  if (!(defender.classData && defender.classData.cloak > 0) || hit.height === 'grab') return false;
  events.push({ type: 'dodge', tick: s.tick, attacker: attacker.id, defender: defender.id });
  return true;
}
