// @ts-check
// What the enemy will do next, in a form the UI can draw: danger cells with the ticks they are active (spec 5.2).
import { getMoveDef, expandMove, phaseOf } from './moves.js';
import { teleportDest, makeHazard } from './sim.js';

/** @typedef {import('./types.js').BattleState} BattleState */

/**
 * @typedef {Object} Intent
 * @property {string} fighterId
 * @property {string|null} moveId
 * @property {string} name
 * @property {'queued'|'acting'|'none'} status
 * @property {number} activeFromTick  ticks from now until the first active tick (1 = next tick)
 * @property {number[]} activeTicks   tick numbers (counted from now) when the move is active
 * @property {{cell:number, ticks:number[], height:string}[]} cells
 * @property {import('./types.js').Hit|null} hit
 * @property {string[]} notes
 * @property {number} recoverTicks    ticks until the enemy can choose again (0 when it already holds an intent)
 * @property {{cells:number[], kind:string, damage:number, activeIn:number, lasts:number}[]} hazards  hazard cells the move will create, with ticks until they hurt
 */

/** Describe the enemy's intent for the arena and the intent panel. @param {BattleState} s @param {'enemy'|'player'} [id] @returns {Intent} */
export function describeIntent(s, id = 'enemy') {
  const f = s.fighters.find((x) => x.id === id);
  if (!f) throw new Error('no such fighter');
  /** @type {Intent} */
  const none = { fighterId: id, moveId: null, name: '', status: 'none', activeFromTick: 0, activeTicks: [], cells: [], hit: null, notes: [], recoverTicks: 0, hazards: [] };
  let moveId, params, startTick;
  if (f.action) { moveId = f.action.moveId; params = f.action.params; startTick = f.action.tick; }
  else if (f.queued) { moveId = f.queued.moveId; params = f.queued.params; startTick = 1; }
  else return none;
  const def = getMoveDef(f, moveId);
  if (!def) return none;
  const ex = expandMove(def, params);
  const activeTicks = [];
  for (let t = startTick; t <= ex.total; t++) if (phaseOf(ex, t) === 'active' && ex.hit && !(ex.hit.multi ? false : f.action && f.action.hasHit)) activeTicks.push(t - startTick + 1);
  const cells = [];
  // A move that has not started yet shows where a teleport will land and which hazard it will make.
  const fresh = !f.action;
  const dest = fresh ? teleportDest(s, f, ex) : null;
  const from = dest !== null ? dest : f.pos;
  const facing = dest !== null ? (s.fighters.find((x) => x.id !== id) || f).pos < dest ? -1 : 1 : f.facing;
  if (ex.hit && activeTicks.length) {
    for (let k = ex.hit.range[0]; k <= ex.hit.range[1]; k++) {
      const cell = from + facing * k;
      if (cell >= 0 && cell < s.stage.width) cells.push({ cell, ticks: activeTicks, height: ex.hit.height });
    }
  }
  const notes = [];
  if (ex.armor) notes.push(`Armored: absorbs ${ex.armor} hit${ex.armor > 1 ? 's' : ''}`);
  if (ex.tags.includes('unparryable')) notes.push('Unparryable');
  if (ex.hit && ex.hit.height === 'grab') notes.push('Unblockable');
  if (ex.selfStunOnWhiff) notes.push(`Stunned ${ex.selfStunOnWhiff} if it misses`);
  if (ex.tags.includes('knockdown')) notes.push('Knocks down');
  if (ex.hit && ex.hit.multi) notes.push('Multi-hit');
  /** @type {Intent['hazards']} */
  const hazards = [];
  if (dest !== null) notes.push(`Teleports to cell ${dest}`);
  if (ex.hazard) {
    notes.push(`Makes ${ex.hazard.kind} cells (${ex.hazard.damage} damage) that hurt ${ex.hazard.delay} ticks after it starts`);
    if (fresh) { const h = makeHazard(s, f, ex.hazard); hazards.push({ cells: h.cells, kind: h.kind, damage: h.damage, activeIn: h.activeOnTick - s.tick, lasts: h.lasts }); }
  }
  const recoverTicks = f.action ? Math.max(0, ex.total - f.action.tick + 1) : 0;
  return { fighterId: id, moveId, name: def.name, status: f.action ? 'acting' : 'queued', activeFromTick: activeTicks[0] || 0, activeTicks, cells, hit: ex.hit, notes, recoverTicks, hazards };
}
