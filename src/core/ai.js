// @ts-check
// Enemy intent selection from behavior scripts (spec 6.1, 6.2). M2 ships the condition vocabulary and `cycle` rules
// (used by the training dummy); M3 adds cooldowns and the full test suite (6.5).
import { ENEMIES } from '../data/enemies.act1.js';
import { nextFloat } from './rng.js';
import { getMoveDef, phaseIndex, phasesOf } from './moves.js';
import { cliffDir } from './stages.js';

/** Turns before a move guarded by `cooldownReady` can be chosen again. */
const COOLDOWN_TURNS = 3;

/** @typedef {import('./types.js').BattleState} BattleState */
/** @typedef {import('./types.js').FighterState} FighterState */

/** @param {BattleState} s @param {FighterState} f */
const foeOf = (s, f) => (s.fighters[0] === f ? s.fighters[1] : s.fighters[0]);

/** @param {any} c @param {BattleState} s @param {FighterState} f */
function holds(c, s, f) {
  if (!c) return true;
  const foe = foeOf(s, f);
  const d = Math.abs(foe.pos - f.pos);
  if (c.dist !== undefined && d !== c.dist) return false;
  if (c.entityInRange !== undefined && !(s.entities || []).some((e) => e.ownerId !== f.id && e.kind === 'guardian' && Math.abs(e.pos - f.pos) <= c.entityInRange)) return false;
  if (c.distGte !== undefined && d < c.distGte) return false;
  if (c.distLte !== undefined && d > c.distLte) return false;
  if (c.selfHpPctLte !== undefined && f.hp * 100 > c.selfHpPctLte * f.maxHp) return false;
  if (c.foeHpPctLte !== undefined && foe.hp * 100 > c.foeHpPctLte * foe.maxHp) return false;
  if (c.foePosture !== undefined && foe.posture !== c.foePosture) return false;
  if (c.foeGuardLte !== undefined && foe.guard > c.foeGuardLte) return false;
  const w = s.stage.width;
  const corner = (/** @type {FighterState} */ x) => x.pos <= 1 || x.pos >= w - 2;
  if (c.foeNearCliff !== undefined && (cliffDir(s, foe) !== 0) !== c.foeNearCliff) return false;
  if (c.selfNearCliff !== undefined && (cliffDir(s, f) !== 0) !== c.selfNearCliff) return false;
  if (c.foeInCorner !== undefined && corner(foe) !== c.foeInCorner) return false;
  if (c.selfInCorner !== undefined && corner(f) !== c.selfInCorner) return false;
  if (c.turnMod !== undefined && s.turn % c.turnMod[0] !== c.turnMod[1]) return false;
  if (c.lastMoveWas !== undefined && f.lastMoveId !== c.lastMoveWas) return false;
  if (c.lastMoveWasNot !== undefined && f.lastMoveId === c.lastMoveWasNot) return false;
  if (c.foeLastMoveWas !== undefined && foe.lastMoveId !== c.foeLastMoveWas) return false;
  if (c.foeLastKind !== undefined) {
    const fd = foe.lastMoveId ? getMoveDef(foe, foe.lastMoveId) : null;
    if (!fd || fd.kind !== c.foeLastKind) return false;
  }
  if (c.cooldownReady !== undefined) {
    const used = /** @type {Record<string, number>} */ (f.classData.used || {})[c.cooldownReady];
    if (used !== undefined && s.turn - used < COOLDOWN_TURNS) return false;
  }
  return true;
}

/**
 * Pick the enemy's next intent. Deterministic given the state (weighted picks use the seeded battle RNG).
 * @param {BattleState} s @param {FighterState} f @returns {{moveId: string, params: Object}}
 */
export function chooseIntent(s, f) {
  const def = ENEMIES[f.defId];
  if (!def) return { moveId: 'hold', params: { duration: 1 } };
  // most enemies keep away from a cliff edge; reckless ones do not (spec 18.6)
  const away = cliffDir(s, f);
  if (away !== 0 && !(/** @type {any} */ (def).reckless) && !(f.stun) && getMoveDef(f, 'step')) {
    return { moveId: 'step', params: { dir: -away === f.facing ? 'fwd' : 'back' } };
  }
  const ph = phaseIndex(def, f);
  // the newest phase that defines a behaviour (a Heat third phase without its own keeps the second phase's)
  let script = /** @type {any[]} */ (def.behavior);
  const phs = phasesOf(def, f);
  for (let k = ph; k > 0; k--) if (phs[k - 1].behavior) { script = phs[k - 1].behavior; break; }
  for (const rule of script) {
    if (rule.cycle) {
      const i = /** @type {number} */ (f.classData.cycleIndex || 0);
      f.classData.cycleIndex = (i + 1) % rule.cycle.length;
      const [moveId, params] = rule.cycle[i % rule.cycle.length];
      return { moveId, params: params || {} };
    }
    if (!holds(rule.if, s, f)) continue;
    let moveId = rule.do;
    if (Array.isArray(moveId)) {
      const total = moveId.reduce((/** @type {number} */ a, /** @type {any} */ p) => a + (p.w || 1), 0);
      let r = nextFloat(s.rng) * total;
      moveId = moveId[moveId.length - 1].move;
      for (const p of rule.do) { r -= p.w || 1; if (r < 0) { moveId = p.move; break; } }
    }
    (f.classData.used ||= {})[moveId] = s.turn;
    return { moveId, params: rule.params || {} };
  }
  return { moveId: 'hold', params: { duration: 1 } };
}
