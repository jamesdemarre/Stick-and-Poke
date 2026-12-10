// @ts-check
// Stage edges, ring-outs, breakable walls and pits (spec 18.6). Pure; called from the sim where knockback and movement end.
import { STAGES, WALL_HP, PIT_DAMAGE, HEAVY_RINGOUT_PCT } from '../data/stages.js';
import { TUNING } from '../data/tuning.js';
import { hasCharm } from '../data/charms.js';

/** @typedef {import('./types.js').BattleState} BattleState */
/** @typedef {import('./types.js').FighterState} FighterState */

/** The state's stage object for a stage id. @param {string} id */
export function makeStage(id) {
  const d = STAGES[id];
  if (!d) return structuredClone(TUNING.defaultStage);
  return { id: d.theme, stageId: d.id, name: d.name, width: d.width, edges: { ...d.edges }, features: d.pits.map((c) => ({ kind: 'pit', cell: c })), wallHp: { left: WALL_HP, right: WALL_HP } };
}

/** @param {BattleState} s */
export const pitCells = (s) => (s.stage.features || []).filter((/** @type {any} */ f) => f.kind === 'pit').map((/** @type {any} */ f) => f.cell);

/** Is this fighter standing on the last cell before a cliff (or the one next to it)? @param {BattleState} s @param {FighterState} f @param {number} [reach] */
export function nearCliff(s, f, reach = 1) {
  const w = s.stage.width;
  return (s.stage.edges.left === 'cliff' && f.pos <= reach - 1 + 0) || (s.stage.edges.right === 'cliff' && f.pos >= w - reach);
}

/** Is the fighter right at the cliff edge (the glow cell)? @param {BattleState} s @param {FighterState} f */
export const onCliffEdge = (s, f) => (s.stage.edges.left === 'cliff' && f.pos === 0) || (s.stage.edges.right === 'cliff' && f.pos === s.stage.width - 1);

/** Which way is the cliff from here: -1 (left), 1 (right) or 0. @param {BattleState} s @param {FighterState} f */
export function cliffDir(s, f) {
  if (s.stage.edges.left === 'cliff' && f.pos <= 1) return -1;
  if (s.stage.edges.right === 'cliff' && f.pos >= s.stage.width - 2) return 1;
  return 0;
}

/** Can this fighter be rung out right now? Bosses are heavy: only below 25% HP. @param {FighterState} d @param {boolean} heavy */
export const canRingOut = (d, heavy) => !heavy || d.hp * 100 < HEAVY_RINGOUT_PCT * d.maxHp;

/**
 * Knockback pushed `d` against an edge with `left` cells to spare. Returns what happened:
 * 'wall' (a wall splat as in 3.3), 'ringout', 'broke' (a breakable wall cracked and may have given way), or null.
 * @param {BattleState} s @param {FighterState} d @param {number} dir @param {boolean} heavy @param {any[]} events @param {number} T
 * @returns {'wall'|'ringout'|'broke'|null}
 */
export function edgeHit(s, d, dir, heavy, events, T) {
  const side = dir > 0 ? 'right' : 'left';
  const kind = s.stage.edges[side];
  if (kind === 'cliff') {
    if (!canRingOut(d, heavy)) return 'wall';   // a heavy boss above 25% HP is too big to go over: it just splats
    if (hasCharm(d, 'grapplingHook') && !d.classData.hookUsed) {
      d.classData.hookUsed = true; d.hp = Math.min(d.hp, 1) || 1;
      events.push({ type: 'hook', tick: T, defender: d.id });
      return null;
    }
    d.hp = 0;
    events.push({ type: 'ringOut', tick: T, defender: d.id });
    return 'ringout';
  }
  if (kind === 'breakable') {
    const hp = (s.stage.wallHp || (s.stage.wallHp = { left: WALL_HP, right: WALL_HP }));
    hp[side] -= 1;
    events.push({ type: 'wallCrack', tick: T, side, left: hp[side] });
    if (hp[side] <= 0) { s.stage.edges[side] = 'cliff'; events.push({ type: 'wallBreak', tick: T, side }); }
    return 'broke';
  }
  return 'wall';
}

/** A fighter standing on a pit cell falls: damage, knockdown, back to the nearest safe cell. Airborne fighters pass over. @param {BattleState} s @param {any[]} events */
export function tickPits(s, events) {
  const pits = pitCells(s);
  if (!pits.length) return;
  for (const f of s.fighters) {
    if (!pits.includes(f.pos) || f.airTicks > 0 || f.hp <= 0) continue;
    const foe = s.fighters.find((x) => x !== f);
    let best = f.pos, bestD = 99;
    for (let c = 0; c < s.stage.width; c++) {
      if (pits.includes(c) || (foe && foe.pos === c)) continue;
      const dist = Math.abs(c - f.pos);
      if (dist < bestD || (dist === bestD && c < best)) { best = c; bestD = dist; }
    }
    f.pos = best;
    f.hp -= PIT_DAMAGE;
    f.stun = { kind: 'knockdown', ticksLeft: TUNING.knockdownTicks, fresh: true };
    f.action = null; f.queued = null;
    events.push({ type: 'pitFall', tick: s.tick, defender: f.id, damage: PIT_DAMAGE });
    events.push({ type: 'knockdown', tick: s.tick, defender: f.id });
  }
}
