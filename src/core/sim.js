// @ts-check
// The tick engine (spec 4.5). stepTick resolves one tick; runUntilHalt runs until somebody must choose.
// The ghost preview calls these same functions on a clone (preview.js).
import { TUNING } from '../data/tuning.js';
import { getMoveDef, expandMove, phaseOf, ownsMove, defaultParams, phaseIndex, phasesOf, moveBlocker } from './moves.js';
import { KI_MAX, FORMS } from '../data/moves.ascendant.js';
import * as Contestant from './contestant.js';
import * as Rogue from './rogue.js';
import * as Stages from './stages.js';
import * as Duelist from './duelist.js';
import { heightConnects, stanceBlocks, comboDamage, comboHitstun, facingToward } from './rules.js';
import { nextInt } from './rng.js';
import { ENEMIES } from '../data/enemies.act1.js';
import { bonusDamage, hasCharm } from '../data/charms.js';

/** @typedef {import('./types.js').BattleState} BattleState */
/** @typedef {import('./types.js').FighterState} FighterState */

/**
 * @typedef {Object} BattleEvent
 * @property {string} type  hit | block | parry | armor | wallSplat | tech | guardBreak | knockdown | whiffStun | ko | error
 * @property {number} tick
 * @property {string} [attacker]
 * @property {string} [defender]
 * @property {string} [moveId]
 * @property {number} [damage]
 * @property {number} [guardDamage]
 * @property {string} [text]
 */

/** @param {FighterState} f */
export const isActionable = (f) => f.action === null && f.stun === null && f.airTicks === 0 && f.posture !== 'down';

/** @param {BattleState} s @param {FighterState} f */
const foeOf = (s, f) => (s.fighters[0] === f ? s.fighters[1] : s.fighters[0]);

/** The expanded move a fighter is performing, or null. @param {FighterState} f */
function exOf(f) {
  if (!f.action) return null;
  const def = getMoveDef(f, f.action.moveId);
  return def ? expandMove(def, f.action.params) : null;
}

/** Posture follows from what the fighter is doing. @param {FighterState} f */
function refreshPosture(f) {
  if (f.stun && f.stun.kind === 'knockdown') f.posture = 'down';
  else if (f.airTicks > 0) f.posture = 'air';
  else if (f.action) { const ex = exOf(f); f.posture = ex ? ex.posture : 'stand'; }
  else if (f.stun && f.stun.kind === 'block') f.posture = f.stun.stance || 'stand';
  else f.posture = 'stand';
}

/** The guard stance a fighter is blocking with right now, or null. @param {FighterState} f @returns {'stand'|'crouch'|null} */
function guardStance(f) {
  if (f.stun && f.stun.kind === 'block') return f.stun.stance || 'stand';
  if (f.action) {
    const ex = exOf(f);
    if (ex && ex.kind === 'guard' && phaseOf(ex, f.action.tick) === 'active') return ex.posture === 'crouch' ? 'crouch' : 'stand';
  }
  return null;
}

/** Number of ticks until the fighter can act, 0 if it can now. @param {FighterState} f */
function ticksUntilFree(f) {
  if (isActionable(f)) return 0;
  let n = 0;
  if (f.stun) n = Math.max(n, f.stun.ticksLeft);
  if (f.action) { const ex = exOf(f); if (ex) n = Math.max(n, ex.total - f.action.tick + 1); }
  n = Math.max(n, f.airTicks);
  return n;
}

/** Advantage for the human fighter: positive when the foe becomes actionable later (spec 4.8). Null when unknown. @param {BattleState} s @returns {number|null} */
export function computeAdvantage(s) {
  const me = s.fighters.find((f) => f.controller === 'human');
  if (!me) return null;
  const foe = foeOf(s, me);
  const mine = isActionable(me) ? s.tick + 1 : s.tick + 1 + ticksUntilFree(me);
  let theirs;
  if (foe.freeTick > s.exchangeStart) theirs = foe.freeTick;
  else if (isActionable(foe)) theirs = mine;
  else theirs = s.tick + 1 + ticksUntilFree(foe);
  return theirs - mine;
}

/**
 * Commit a choice: validate, pay the cost, queue it, log it (spec 5.1, 18.0).
 * @param {BattleState} s @param {'player'|'enemy'} fighterId @param {string} moveId @param {Object} [params]
 * @returns {{ok: true} | {ok: false, reason: string}}
 */
export function commitChoice(s, fighterId, moveId, params = {}) {
  const f = s.fighters.find((x) => x.id === fighterId);
  if (!f) return { ok: false, reason: 'no such fighter' };
  if (!isActionable(f)) return { ok: false, reason: 'not actionable' };
  if (f.queued) return { ok: false, reason: 'already queued' };
  const def = getMoveDef(f, moveId);
  if (!def || !ownsMove(f, moveId)) return { ok: false, reason: `no such move: ${moveId}` };
  const full = { ...defaultParams(def), ...params };
  const blocked = moveBlocker(f, def, s, full);
  if (blocked) return { ok: false, reason: `${def.name}: ${blocked}` };
  Duelist.pay(s, f, def, []);
  if (f.usesStamina) f.stamina -= def.cost;
  if (def.kiCost) f.classData.ki = /** @type {number} */ (f.classData.ki || 0) - def.kiCost;
  f.queued = { moveId, params: full };
  s.choiceLog.push({ turn: s.turn, fighterId, moveId, params: full });
  if (f.controller === 'human') { s.exchangeStart = s.tick + 1; s.turn += 1; }
  return { ok: true };
}

/** Where a teleporting move would put its user, or null if it cannot go. @param {BattleState} s @param {FighterState} f @param {{teleport?: string}} ex */
export function teleportDest(s, f, ex) {
  if (ex.teleport !== 'behindFoe') return null;
  const foe = foeOf(s, f);
  const dest = foe.pos + (foe.pos >= f.pos ? 1 : -1);
  return dest >= 0 && dest <= s.stage.width - 1 && dest !== foe.pos ? dest : null;
}

/**
 * The cells and timing of the hazard a move creates, as it would be made right now (also used by the intent display).
 * Cell spec: {base: 'foe'|'self', offsets: [..]} or {all: true, safe: {base, offsets}} (every cell but the safe ones).
 * @param {BattleState} s @param {FighterState} f @param {any} spec @returns {import('./types.js').Hazard}
 */
export function makeHazard(s, f, spec) {
  const foe = foeOf(s, f);
  const c = spec.cells;
  const at = (/** @type {string} */ base) => (base === 'self' ? f.pos : foe.pos);
  /** @type {number[]} */
  let cells;
  if (c.all) {
    const safe = new Set((c.safe.offsets).map((/** @type {number} */ o) => at(c.safe.base) + o));
    cells = Array.from({ length: s.stage.width }, (_, i) => i).filter((i) => !safe.has(i) && i !== f.pos);
  } else cells = c.offsets.map((/** @type {number} */ o) => at(c.base) + o).filter((/** @type {number} */ i) => i >= 0 && i < s.stage.width);
  return { cells, kind: spec.kind, damage: spec.damage, activeOnTick: s.tick + spec.delay, lasts: spec.lasts || 1, ownerId: f.id, harms: spec.harms || 'all' };
}

/** @param {BattleState} s @param {FighterState} f */
function startAction(s, f, events) {
  const q = /** @type {NonNullable<FighterState['queued']>} */ (f.queued);
  const def = /** @type {import('./types.js').MoveDef} */ (getMoveDef(f, q.moveId));
  const ex = expandMove(def, q.params);
  f.queued = null;
  f.action = { moveId: q.moveId, params: q.params, tick: 1, hasHit: false, hitsLanded: 0, armorLeft: ex.armor || 0 };
  f.lastMoveId = q.moveId;
  if (ex.airTicks) f.airTicks = ex.airTicks;
  if (ex.empower) f.statuses.empowered = ex.empower;
  if (ex.form) { f.classData.form = ex.form; f.classData.drain = 0; }
  const dest = teleportDest(s, f, ex);
  if (dest !== null) f.pos = dest;
  if (ex.hazard) (s.hazards ||= []).push(makeHazard(s, f, ex.hazard));
  if (Duelist.onEnemyMoveStart(f, ex, s, events)) { refreshPosture(f); return; }
  Contestant.onMoveStart(s, f, ex, events);
  Duelist.onMoveStart(s, f, ex, events);
  Rogue.onMoveStart(s, f, ex, events);
  refreshPosture(f);
}

/** Step 2: movement in single-cell sub-steps (spec 4.4). @param {BattleState} s */
function movement(s) {
  const [A, B] = s.fighters;
  const fs = [A, B];
  const sign = [0, 0], rem = [0, 0];
  fs.forEach((f, i) => {
    const ex = exOf(f);
    if (!ex || f.stun) return;
    const m = (ex.motion[f.action ? f.action.tick - 1 : 0] || 0) * f.facing;
    sign[i] = Math.sign(m);
    rem[i] = Math.abs(m);
  });
  const width = s.stage.width;
  const steps = Math.max(rem[0], rem[1]);
  for (let st = 0; st < steps; st++) {
    /** @type {(number|null)[]} */
    const prop = [null, null];
    for (let i = 0; i < 2; i++) {
      if (rem[i] <= 0) continue;
      const target = fs[i].pos + sign[i];
      if (target < 0 || target > width - 1) { rem[i] = 0; continue; }
      if (Duelist.blocksMove(s, fs[i], target)) { rem[i] = 0; continue; }
      prop[i] = target;
    }
    const air = [fs[0].airTicks > 0, fs[1].airTicks > 0];
    if (prop[0] !== null && prop[0] === prop[1] && !air[0] && !air[1]) { prop[0] = null; prop[1] = null; }
    const final = [prop[0], prop[1]];
    for (let i = 0; i < 2; i++) {
      const p = prop[i];
      if (p === null || air[i]) continue;
      const j = 1 - i;
      if (fs[j].pos === p && !air[j]) {
        const movingAway = prop[j] !== null && prop[j] !== fs[i].pos;
        if (!movingAway) final[i] = null;
      }
    }
    for (let i = 0; i < 2; i++) {
      if (final[i] !== null) { fs[i].pos = /** @type {number} */ (final[i]); fs[i].lastDir = sign[i]; }
      if (prop[i] !== null) rem[i] -= 1;
    }
  }
  A.facing = facingToward(A.pos, B.pos, A.facing);
  B.facing = facingToward(B.pos, A.pos, B.facing);
}

/**
 * @typedef {Object} Connect
 * @property {any} [projectile]
 * @property {FighterState} a attacker
 * @property {FighterState} d defender
 * @property {import('./moves.js').ExpandedMove} ex
 * @property {import('./types.js').Hit} hit
 */

/** Step 3: collect every hit that connects this tick, before applying any. @param {BattleState} s @returns {Connect[]} */
export function collectHits(s, events = /** @type {BattleEvent[]} */ ([])) {
  /** @type {Connect[]} */
  const out = [];
  for (const a of s.fighters) {
    const ex = exOf(a);
    if (!ex || !a.action || !ex.hit || ex.tags.includes('projectile')) continue;
    if (phaseOf(ex, a.action.tick) !== 'active') continue;
    if (a.action.hasHit && !ex.hit.multi) continue;
    const d = foeOf(s, a);
    const dx = (d.pos - a.pos) * a.facing;
    const behind = /** @type {any} */ (ex.hit).behind && -dx >= ex.hit.range[0] && -dx <= ex.hit.range[1];
    if (!behind && (dx < ex.hit.range[0] || dx > ex.hit.range[1])) continue;
    const dex = exOf(d);
    if (dex && d.action) {
      if (dex.invuln && dex.invuln.includes(d.action.tick)) continue;
      if (dex.invulnAir && a.airTicks > 0 && dex.invulnAir.includes(d.action.tick)) continue;
    }
    const downed = d.posture === 'down';
    if (!heightConnects(ex.hit.height, d.posture, ex.tags.includes('otg'))) continue;
    if (ex.hit.height === 'grab' && (d.stun || downed)) continue;
    if (downed && d.stun && d.stun.kind !== 'knockdown') continue;
    if (Rogue.dodges(s, a, d, ex.hit, events)) { a.action.hasHit = true; continue; }
    if (Duelist.intercept(s, a, d, ex.hit.damage, events)) { a.action.hasHit = true; continue; }
    out.push({ a, d, ex, hit: ex.hit });
  }
  return out;
}

/** Push fighters apart until `dist` cells separate them (tech). @param {BattleState} s @param {number} dist */
function separate(s, dist) {
  const [left, right] = s.fighters[0].pos <= s.fighters[1].pos ? [s.fighters[0], s.fighters[1]] : [s.fighters[1], s.fighters[0]];
  let need = dist - Math.abs(right.pos - left.pos);
  const w = s.stage.width;
  while (need > 0) {
    if (left.pos > 0) left.pos -= 1;
    else if (right.pos < w - 1) right.pos += 1;
    else break;
    need -= 1;
  }
}

/** Move `d` up to `cells` cells away from `from`. Returns cells left over when stopped by a wall. @param {BattleState} s @param {FighterState} d @param {number} fromPos @param {number} cells */
function knock(s, d, fromPos, cells) {
  const dir = d.pos > fromPos ? 1 : d.pos < fromPos ? -1 : -d.facing;
  let left = cells;
  while (left > 0) {
    const t = d.pos + dir;
    if (t < 0 || t > s.stage.width - 1) break;
    d.pos = t;
    left -= 1;
  }
  return { left, dir };
}

/** Step 4: resolve the collected hits. @param {BattleState} s @param {Connect[]} hits @param {BattleEvent[]} events */
function resolveHits(s, hits, events) {
  const T = s.tick;
  // Strike beats grab on the same tick: a grab is cancelled if its user is also struck.
  let list = hits.filter((h) => !(h.hit.height === 'grab' && hits.some((o) => o.hit.height !== 'grab' && o.d === h.a)));
  // Grab vs grab: a tech.
  const grabs = list.filter((h) => h.hit.height === 'grab');
  if (grabs.length === 2 && grabs[0].a === grabs[1].d) {
    for (const f of s.fighters) { f.action = null; refreshPosture(f); }
    separate(s, 2);
    events.push({ type: 'tech', tick: T, text: 'Grabs tech: both pushed apart.' });
    list = list.filter((h) => h.hit.height !== 'grab');
  }
  // Decide every outcome from the state before anything is applied, so trades are fair.
  const plans = list.map((h) => {
    const { a, d, ex, hit } = h;
    const dex = exOf(d);
    const strike = hit.height !== 'grab';
    const unparryable = ex.tags.includes('unparryable') || (hit.multi && a.action !== null && a.action.hitsLanded > 0);
    if (strike && !unparryable && dex && d.action && dex.kind === 'parry' && phaseOf(dex, d.action.tick) === 'active') return { h, kind: 'parry' };
    const stance = guardStance(d);
    if (stance && stanceBlocks(stance, hit.height)) return { h, kind: 'block', stance };
    if (strike && d.action && d.action.armorLeft > 0 && dex && phaseOf(dex, d.action.tick) !== 'recovery') return { h, kind: 'armor' };
    return { h, kind: 'hit' };
  });
  for (const p of plans) {
    const { a, d, ex, hit } = p.h;
    const proj = /** @type {any} */ (p.h).projectile;
    const mark = () => { if (a.action && !proj) { a.action.hasHit = true; a.action.hitsLanded += 1; } };
    if (p.kind === 'parry') {
      if (!proj) { a.action = null; a.stun = { kind: 'parried', ticksLeft: TUNING.parriedStun, fresh: true }; }
      d.action = null;
      refreshPosture(a); refreshPosture(d);
      events.push({ type: 'parry', tick: T, attacker: a.id, defender: d.id, moveId: ex.id });
    } else if (p.kind === 'block') {
      mark();
      Contestant.onBlocked(s, d, events);
      const gd = hit.guardDamage * (ex.tags.includes('guardCrush') ? 2 : 1);
      d.guard -= gd;
      d.guardTicks = 0;
      d.action = null;
      if (d.guard <= 0 && hasCharm(d, 'dragonBuckler') && !d.classData.bucklerUsed) {
        d.classData.bucklerUsed = true;
        d.guard = 1;
        d.stun = { kind: 'block', ticksLeft: hit.blockstun, fresh: true, stance: /** @type {any} */ (p).stance };
        events.push({ type: 'block', tick: T, attacker: a.id, defender: d.id, moveId: ex.id, guardDamage: gd });
      } else if (d.guard <= 0) {
        d.guard = 0;
        d.stun = { kind: 'guardbreak', ticksLeft: TUNING.guardBreakStun, fresh: true };
        events.push({ type: 'guardBreak', tick: T, attacker: a.id, defender: d.id, moveId: ex.id, guardDamage: gd });
      } else {
        d.stun = { kind: 'block', ticksLeft: Math.max(1, hit.blockstun - (hasCharm(d, 'crackedHourglass') ? 1 : 0)), fresh: true, stance: /** @type {any} */ (p).stance };
        events.push({ type: 'block', tick: T, attacker: a.id, defender: d.id, moveId: ex.id, guardDamage: gd });
      }
      knock(s, d, a.pos, Math.floor(hit.knockback / 2));
      refreshPosture(d);
    } else {
      mark();
      const n = d.comboHitsTaken + 1;
      const airborne = d.airTicks > 0;
      let base = hit.damage;
      if (ex.tags.includes('antiAir') && airborne) base += TUNING.antiAirBonus;
      if (ex.kind === 'strike' && a.statuses.empowered) { base += a.statuses.empowered; delete a.statuses.empowered; }
      if (a.usesStamina) base += bonusDamage(a, d);
      let dmg = comboDamage(base, n);
      { const dex2 = exOf(d); if (dex2 && dex2.tags.includes('vulnerable')) dmg += Math.max(1, Math.floor(dmg / 2)); }
      if (a.classData.ki !== undefined && p.kind === 'hit') a.classData.ki = Math.min(KI_MAX, /** @type {number} */ (a.classData.ki) + 1);
      d.comboHitsTaken = n;
      d.ticksOutOfHitstun = 0;
      if (p.kind === 'armor') {
        d.hp -= dmg;
        s.stats[d.id === 'enemy' ? 'damageDealt' : 'damageTaken'] += dmg;
        if (d.action) d.action.armorLeft -= 1;
        events.push({ type: 'armor', tick: T, attacker: a.id, defender: d.id, moveId: ex.id, damage: dmg });
        continue;
      }
      let hs = comboHitstun(hit.hitstun, n);
      if (hit.height === 'grab' && d.classData.tailWeak) hs += 2;
      if (ex.tags.includes('antiAir') && airborne) hs += TUNING.antiAirBonus;
      d.action = null;
      d.airTicks = 0;
      const knockdown = ex.tags.includes('knockdown') || airborne;
      if (knockdown) d.stun = { kind: 'knockdown', ticksLeft: hit.hitstun > 0 && ex.tags.includes('knockdown') ? hit.hitstun : TUNING.knockdownTicks, fresh: true };
      else d.stun = { kind: 'hit', ticksLeft: hs, fresh: true };
      refreshPosture(d);
      // Movement from the hit.
      if (ex.tags.includes('swapSides') && a.action && a.action.params && /** @type {any} */ (a.action.params).dir === 'back') {
        const t = a.pos; a.pos = d.pos; d.pos = t;
      } else if (hit.pull) {
        const dir = a.pos > d.pos ? 1 : -1;
        let left = hit.pull;
        while (left > 0 && Math.abs(a.pos - d.pos) > 1) { d.pos += dir; left -= 1; }
      } else if (hit.knockback > 0) {
        const r = knock(s, d, a.pos, hit.knockback);
        const edge = r.dir > 0 ? s.stage.edges.right : s.stage.edges.left;
        const heavy = !!(ENEMIES[d.defId] && ENEMIES[d.defId].tier === 'boss');
        const edgeResult = r.left > 0 && edge !== 'wall' ? Stages.edgeHit(s, d, r.dir, heavy, events, T) : null;
        if (edgeResult === 'ringout') dmg = 0;
        if (r.left > 0 && (edge === 'wall' || edgeResult === 'wall' || edgeResult === 'broke') && !d.wallSplatUsed) {
          d.wallSplatUsed = true;
          const bounce = ex.tags.includes('wallBounce');
          if (d.stun.kind === 'hit') d.stun.ticksLeft += bounce ? TUNING.wallBounceHitstun : TUNING.wallSplatHitstun;
          if (!hasCharm(d, 'ironBoots')) dmg += TUNING.wallSplatDamage;
          if (bounce) { const back = d.pos - r.dir; if (back >= 0 && back <= s.stage.width - 1 && back !== a.pos) d.pos = back; }
          events.push({ type: 'wallSplat', tick: T, attacker: a.id, defender: d.id, moveId: ex.id });
        }
      }
      if (a.defId === 'fighter' && a.usesStamina && (d.classData.momentumGiven || 0) < TUNING.momentumMax) {
        d.classData.momentumGiven = (d.classData.momentumGiven || 0) + 1;
        a.stamina = Math.min(a.maxStamina, a.stamina + 1);
        events.push({ type: 'momentum', tick: T, attacker: a.id });
      }
      d.hp -= dmg;
      s.stats[d.id === 'enemy' ? 'damageDealt' : 'damageTaken'] += dmg;
      events.push({ type: 'hit', tick: T, attacker: a.id, defender: d.id, moveId: ex.id, damage: dmg });
      Contestant.onHitLanded(s, a, d, ex, { knockdown, splat: events.some((e) => e.type === 'wallSplat' && e.tick === T && e.attacker === a.id) }, events);
      if (knockdown) {
        events.push({ type: 'knockdown', tick: T, defender: d.id });
        if (hasCharm(a, 'bloodstone')) a.hp = Math.min(a.maxHp, a.hp + 1);
      }
    }
  }
  for (const f of s.fighters) f.facing = facingToward(f.pos, foeOf(s, f).pos, f.facing);
}

/** A projectile move spawns its projectile on its first active tick (spec 4.7). @param {BattleState} s */
function spawnProjectiles(s) {
  for (const f of s.fighters) {
    const ex = exOf(f);
    if (!ex || !f.action || !ex.hit || !ex.tags.includes('projectile') || f.stun) continue;
    if (f.action.tick !== ex.startup + 1) continue;
    const pr = /** @type {any} */ (ex).projectile || { speed: 2, life: 5 };
    s.projectiles.push({ ownerId: f.id, moveId: ex.id, pos: f.pos, dir: f.facing, speed: pr.speed, ticksLeft: pr.life, hit: { ...ex.hit } });
  }
}

/**
 * Move every projectile `speed` cells in single-cell sub-steps; each cell checks the opposing fighter. Two projectiles
 * that meet cancel each other. Returns the hits that connected (the projectile is removed when it hits or expires).
 * @param {BattleState} s @returns {Connect[]}
 */
function moveProjectiles(s, events = /** @type {BattleEvent[]} */ ([])) {
  /** @type {Connect[]} */
  const out = [];
  const gone = new Set();
  const list = s.projectiles;
  for (let st = 0; st < 8; st++) {
    let moved = false;
    for (const p of list) {
      if (gone.has(p) || p.speed <= st) continue;
      p.pos += p.dir; moved = true;
      if (p.pos < 0 || p.pos > s.stage.width - 1) { gone.add(p); continue; }
      const other = list.find((q) => q !== p && !gone.has(q) && q.ownerId !== p.ownerId && q.pos === p.pos);
      if (other) { gone.add(p); gone.add(other); continue; }
      const owner = /** @type {FighterState} */ (s.fighters.find((f) => f.id === p.ownerId));
      const d = foeOf(s, owner);
      if (d.pos === p.pos && Rogue.dodges(s, owner, d, p.hit, events)) continue;
      if (Duelist.intercept(s, owner, d, p.hit.damage, events, p.pos)) { gone.add(p); continue; }
      if (d.pos === p.pos && heightConnects(p.hit.height, d.posture, false)) {
        const base = getMoveDef(owner, p.moveId);
        if (!base) { gone.add(p); continue; }
        out.push({ a: owner, d, ex: expandMove(base, {}), hit: p.hit, projectile: p });
        gone.add(p);
      }
    }
    if (!moved) break;
  }
  for (const p of list) { p.ticksLeft -= 1; if (p.ticksLeft <= 0) gone.add(p); }
  s.projectiles = list.filter((p) => !gone.has(p));
  return out;
}

/** Step 4b: hazards hurt whoever stands in them on the ground. Expired hazards are removed. @param {BattleState} s @param {BattleEvent[]} events */
function tickHazards(s, events) {
  const list = s.hazards || [];
  for (const h of list) {
    if (s.tick < h.activeOnTick || s.tick >= h.activeOnTick + h.lasts) continue;
    for (const f of s.fighters) {
      if (f.airTicks > 0 || !h.cells.includes(f.pos)) continue;
      if (h.harms === 'enemies' && f.id === h.ownerId) continue;
      const dmg = Math.max(0, h.damage - (hasCharm(f, 'ashenCloak') ? 1 : 0));
      if (dmg <= 0) continue;
      f.hp -= dmg;
      s.stats[f.id === 'enemy' ? 'damageDealt' : 'damageTaken'] += dmg;
      events.push({ type: 'hazard', tick: s.tick, defender: f.id, damage: dmg, text: h.kind });
    }
  }
  s.hazards = list.filter((h) => s.tick < h.activeOnTick + h.lasts - 1);
}

/** Announce an enemy's phase change when its HP crosses a threshold (spec 6.3 bosses). @param {BattleState} s @param {BattleEvent[]} events */
function checkPhases(s, events) {
  for (const f of s.fighters) {
    const def = ENEMIES[f.defId];
    if (!def || !def.phases || f.hp <= 0) continue;
    const idx = phaseIndex(def, f);
    if ((f.classData.phase || 0) !== idx) {
      f.classData.phase = idx;
      events.push({ type: 'phase', tick: s.tick, defender: f.id, text: phasesOf(def, f)[idx - 1].banner });
    }
  }
}

/** Step 5: advance timers. @param {BattleState} s @param {BattleEvent[]} events */
function advanceTimers(s, events) {
  const landed = [];
  for (const f of s.fighters) {
    if (f.action) {
      const ex = exOf(f);
      if (ex) {
        const lastActive = ex.startup + ex.active;
        if (ex.selfStunOnWhiff && f.action.tick === lastActive && !f.action.hasHit) {
          f.action = null;
          f.stun = { kind: 'whiff', ticksLeft: ex.selfStunOnWhiff, fresh: true };
          events.push({ type: 'whiffStun', tick: s.tick, defender: f.id, moveId: ex.id });
        } else {
          f.action.tick += 1;
          if (f.action.tick > ex.total) {
            if (ex.restoreStamina && f.usesStamina) f.stamina = Math.min(f.maxStamina, f.stamina + ex.restoreStamina);
            f.action = null;
          }
        }
      } else f.action = null;
    }
    if (f.stun) {
      if (f.stun.fresh) delete f.stun.fresh;
      else f.stun.ticksLeft -= 1;
      if (f.stun.ticksLeft <= 0) {
        if (f.stun.kind === 'guardbreak') f.guard = f.maxGuard;
        f.stun = null;
      }
    }
    if (f.airTicks > 0) {
      f.airTicks -= 1;
      if (f.airTicks === 0) landed.push(f);
    }
    refreshPosture(f);
  }
  // Landing push-out (spec 4.4).
  const [A, B] = s.fighters;
  for (const f of landed) {
    const o = foeOf(s, f);
    if (f.pos === o.pos && o.airTicks === 0) {
      const dir = f.lastDir || f.facing;
      const t = f.pos + dir;
      if (t >= 0 && t <= s.stage.width - 1) f.pos = t;
      else o.pos = Math.min(s.stage.width - 1, Math.max(0, o.pos - dir));
    }
  }
  A.facing = facingToward(A.pos, B.pos, A.facing);
  B.facing = facingToward(B.pos, A.pos, B.facing);
}

/** Per-tick resource regen, free transitions and combo reset (spec 3.3: gained per tick, never per decision). @param {BattleState} s */
/** Ki (class resource): passive gain, held-move gain, form drain and the revert. @param {BattleState} s @param {FighterState} f @param {BattleEvent[]} events */
function kiTick(s, f, events) {
  if (f.classData.ki === undefined) return;
  let ki = /** @type {number} */ (f.classData.ki);
  f.classData.kiTicks = /** @type {number} */ (f.classData.kiTicks || 0) + 1;
  const form = /** @type {string|undefined} */ (f.classData.form);
  if (f.classData.kiTicks >= 3) { f.classData.kiTicks = 0; if (!form || form === 'base') ki += 1; }   // forms drain instead of filling
  if (form && form !== 'base') {
    f.classData.drain = /** @type {number} */ (f.classData.drain || 0) + 1;
    if (f.classData.drain >= (FORMS[form] || { every: 3 }).every) { f.classData.drain = 0; ki -= 1; }
    if (ki <= 0) {
      ki = 0; f.classData.form = 'base';
      f.stamina = 0; f.guard = Math.max(0, f.guard - 2);
      events.push({ type: 'revert', tick: s.tick, attacker: f.id });
    }
  }
  f.classData.ki = Math.min(KI_MAX, ki);
}

function perTickBookkeeping(s, events) {
  for (const f of s.fighters) {
    if (f.usesStamina) {
      if (f.stamina < f.maxStamina) {
        f.staminaTicks += 1;
        if (hasCharm(f, 'stonePatient') && f.action && f.action.moveId === 'hold') f.staminaTicks += 1;
        if (f.staminaTicks >= TUNING.staminaRegenEvery) { f.stamina += 1; f.staminaTicks = 0; }
      } else f.staminaTicks = 0;
    }
    const blocking = f.stun !== null && (f.stun.kind === 'block' || f.stun.kind === 'guardbreak');
    if (blocking) f.guardTicks = 0;
    else if (f.guard < f.maxGuard) {
      f.guardTicks += hasCharm(f, 'tallowCandle') ? 2 : 1;
      if (f.guardTicks >= TUNING.guardRegenEvery) { f.guard += 1; f.guardTicks = 0; }
    } else f.guardTicks = 0;
    const regen = ENEMIES[f.defId] && ENEMIES[f.defId].passives && /** @type {any} */ (ENEMIES[f.defId].passives).regenIfNotHit;
    if (regen) {
      const last = /** @type {number} */ (f.classData.lastHp ?? f.hp);
      f.classData.calm = f.hp < last ? 0 : /** @type {number} */ (f.classData.calm || 0) + 1;
      if (f.classData.calm >= 4) { f.hp = Math.min(f.maxHp, f.hp + regen); f.classData.calm = 0; }
      f.classData.lastHp = f.hp;
    }
    kiTick(s, f, events);
    Duelist.tick(s, f, events);
    Rogue.tick(s, f, events);
    const free = isActionable(f);
    if (free && !f.wasFree) f.freeTick = s.tick + 1;
    f.wasFree = free;
    const inHitstun = f.stun !== null && (f.stun.kind === 'hit' || f.stun.kind === 'knockdown');
    if (inHitstun) f.ticksOutOfHitstun = 0;
    else {
      f.ticksOutOfHitstun += 1;
      if (f.ticksOutOfHitstun >= TUNING.comboEndTicks) { f.comboHitsTaken = 0; f.wallSplatUsed = false; f.classData.momentumGiven = 0; }
    }
  }
}

/** What each fighter was doing during the tick being resolved (for the timeline). @param {BattleState} s */
function duringTick(s) {
  return s.fighters.map((f) => {
    if (f.stun) return f.stun.kind;
    const ex = exOf(f);
    return ex && f.action ? phaseOf(ex, f.action.tick) : 'idle';
  });
}

/** A small, render-ready snapshot (spec 5.3). @param {BattleState} s @param {BattleEvent[]} events @param {string[]} [during] */
function snapshot(s, events, during) {
  return {
    tick: s.tick,
    fighters: s.fighters.map((f) => {
      const ex = exOf(f);
      let phase = 'idle';
      let phaseTick = 0;
      if (f.stun) { phase = f.stun.kind; phaseTick = f.stun.ticksLeft; }
      else if (ex && f.action) { phase = phaseOf(ex, f.action.tick); phaseTick = f.action.tick; }
      else if (f.airTicks > 0) phase = 'air';
      return { id: f.id, tickPhase: during ? during[s.fighters.indexOf(f)] : null, defId: f.defId, params: f.action ? f.action.params : null, pos: f.pos, facing: f.facing, posture: f.posture, moveId: f.action ? f.action.moveId : null, phase, phaseTick,
        stunKind: f.stun ? f.stun.kind : null, hp: f.hp, guard: f.guard, stamina: f.stamina, ki: f.classData.ki ?? null, form: f.classData.form ?? null, hype: f.classData.hype ?? null, weapon: f.classData.weapon ?? null,
        rogue: Array.isArray(f.classData.dice) ? { dice: [...f.classData.dice], cloak: f.classData.cloak || 0 } : null,
        duel: Array.isArray(f.classData.deck) ? { ankh: f.classData.ankh, hand: [...f.classData.hand], deck: f.classData.deck.length, discard: f.classData.discard.length, top: f.classData.deck[0] || null, scarabUsed: f.classData.scarabUsed } : null };
    }),
    projectiles: s.projectiles.map((p) => ({ ownerId: p.ownerId, pos: p.pos, dir: p.dir })),
    entities: (s.entities || []).map((e) => ({ id: e.id, kind: e.kind, pos: e.pos, ownerId: e.ownerId, hp: e.hp, maxHp: e.maxHp, role: e.role, cardId: e.cardId, in: e.kind === 'guardian' ? Math.max(0, (e.nextAct || 0) - s.tick) : e.kind === 'bomb' ? Math.max(0, e.explodeOn - s.tick) : e.kind === 'crate' && !e.landed ? Math.max(0, e.landsOn - s.tick) : 0, landed: !!e.landed, contents: e.contents || null })),
    hazards: (s.hazards || []).map((h) => ({ cells: h.cells, kind: h.kind, activeOnTick: h.activeOnTick, lasts: h.lasts })),
    events,
  };
}

/** Snapshot of the current state with no events (for drawing the idle scene). @param {BattleState} s */
export const snapshotState = (s) => snapshot(s, []);

/** Resolve exactly one tick (spec 4.5). Returns the frame snapshot. @param {BattleState} s */
export function stepTick(s) {
  s.tick += 1;
  /** @type {BattleEvent[]} */
  const events = [];
  for (const f of s.fighters) if (f.queued && isActionable(f)) startAction(s, f, events);
  for (const f of s.fighters) { const ex = exOf(f); if (ex) { Contestant.onActiveTick(s, f, ex, events); Duelist.onActiveTick(s, f, ex, events); } }
  movement(s);
  spawnProjectiles(s);
  resolveHits(s, [...collectHits(s, events), ...moveProjectiles(s, events)], events);
  tickHazards(s, events);
  Stages.tickPits(s, events);
  Contestant.tickEntities(s, events);
  Duelist.tickEntities(s, events);
  const during = duringTick(s);
  for (const f of s.fighters) { const ex = exOf(f); if (ex && ex.kiPerTick && f.classData.ki !== undefined) f.classData.ki = Math.min(KI_MAX, /** @type {number} */ (f.classData.ki) + ex.kiPerTick); }
  advanceTimers(s, events);
  perTickBookkeeping(s, events);
  checkPhases(s, events);
  const [P, E] = s.fighters;
  const pKo = P.hp <= 0, eKo = E.hp <= 0;
  if (pKo || eKo) {
    let winner;
    if (pKo && eKo) winner = s.mode === 'versus' ? 'draw' : 'player';
    else winner = pKo ? 'enemy' : 'player';
    s.result = { winner: /** @type {any} */ (winner) };
    for (const f of s.fighters) if (f.hp <= 0) events.push({ type: 'ko', tick: s.tick, defender: f.id });
    Contestant.onBattleEnd(s, events);
  }
  return snapshot(s, events, during);
}

/**
 * Ask every AI-controlled, actionable, unqueued fighter for an intent. In preview mode it halts instead (the preview can't
 * know a choice the enemy hasn't made yet). Returns 'horizon' when it did.
 * @param {BattleState} s @param {'live'|'preview'} mode @param {{ai?: (s: BattleState, f: FighterState) => {moveId: string, params?: Object}}} [opts]
 */
export function planIntents(s, mode, opts = {}) {
  for (const f of s.fighters) {
    if (f.controller !== 'ai' || f.queued || !isActionable(f)) continue;
    if (mode === 'preview') return 'horizon';
    const choice = opts.ai ? opts.ai(s, f) : { moveId: 'hold', params: {} };
    const r = commitChoice(s, f.id, choice.moveId, choice.params || {});
    if (!r.ok) commitChoice(s, f.id, 'hold', {});
  }
  return null;
}

/**
 * Run ticks until somebody must choose (spec 4.5, halting rules).
 * @param {BattleState} s @param {'live'|'preview'} [mode] @param {{ai?: (s: BattleState, f: FighterState) => {moveId: string, params?: Object}}} [opts]
 */
export function runUntilHalt(s, mode = 'live', opts = {}) {
  /** @type {ReturnType<typeof snapshot>[]} */
  const frames = [];
  /** @type {BattleEvent[]} */
  const events = [];
  const startTick = s.tick;
  /** @param {string} reason @param {string|null} [who] */
  const done = (reason, who = null) => ({
    frames, events, haltReason: reason, haltTick: s.tick, startTick, fighterId: who,
    advantage: reason === 'playerDecision' ? computeAdvantage(s) : null,
  });
  if (planIntents(s, mode, opts) === 'horizon') return done('horizon');
  for (;;) {
    if (s.tick - startTick >= TUNING.tickCap) {
      events.push({ type: 'error', tick: s.tick, text: 'tick cap reached' });
      return done('cap');
    }
    const frame = stepTick(s);
    frames.push(frame);
    events.push(...frame.events);
    if (s.result) return done('ko');
    if (planIntents(s, mode, opts) === 'horizon') return done('horizon');
    const human = s.fighters.find((f) => f.controller === 'human' && !f.queued && isActionable(f));
    if (human) return done('playerDecision', human.id);
  }
}

/** Convenience for AI callbacks that want a seeded random pick. @template T @param {BattleState} s @param {T[]} arr */
export const seededPick = (s, arr) => arr[nextInt(s.rng, arr.length)];
