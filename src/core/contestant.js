// @ts-check
// Class hooks for the audience-driven fighter: board entities (crates, bombs, tripwires), the Hype resource, sponsor
// crates, improvised weapons and achievements (spec 9.6, 9.8). Everything here is plain data on the battle state and
// runs inside the one simulation, so previews and real turns are identical. Battle code never checks a class id: it
// calls these hooks, which do nothing for a fighter without `classData.hype`.
import { TUNING } from '../data/tuning.js';
import { nextInt } from './rng.js';
import { HYPE_MAX, CRATE_THRESHOLDS, CRATE_FALL_TICKS, BOMB_FUSE, CONTENTS, contentById, WEAPONS, ACHIEVEMENTS } from '../data/moves.contestant.js';

/** @typedef {import('./types.js').BattleState} BattleState */
/** @typedef {import('./types.js').FighterState} FighterState */

/** @param {BattleState} s @param {FighterState} f */
const foe = (s, f) => (s.fighters[0] === f ? s.fighters[1] : s.fighters[0]);
/** @param {FighterState} f */
export const hasHype = (f) => f.classData.hype !== undefined;

/** Starting class data for a fighter that uses Hype. @param {{quality?: number, fourth?: boolean}} [sponsor] */
export const initHype = (sponsor = {}) => ({ hype: 0, used: [], announced: 0, blocks: 0, bombHits: 0, weapon: null, quality: sponsor.quality || 0, fourth: !!sponsor.fourth });

/** @param {BattleState} s @param {string} kind @param {Object} e */
function addEntity(s, kind, e) {
  const list = (s.entities ||= []);
  const id = (s.nextEntityId = (s.nextEntityId || 0) + 1);
  const ent = { id, kind, hp: 1, ...e };
  list.push(/** @type {any} */ (ent));
  return ent;
}

/** @param {BattleState} s @param {string} id */
function achieve(s, id, events, who) {
  const got = (s.achieved ||= []);
  if (got.includes(id)) return;
  got.push(id);
  events.push({ type: 'achievement', tick: s.tick, attacker: who, text: /** @type {any} */ (ACHIEVEMENTS)[id].name });
}

/** Roll what a crate holds (deterministic from the battle's RNG; quality only changes numbers, not the roll). @param {BattleState} s */
function rollContents(s) {
  const total = CONTENTS.reduce((a, c) => a + c.weight, 0);
  let r = nextInt(s.rng, total);
  for (const c of CONTENTS) { r -= c.weight; if (r < 0) return c.id; }
  return CONTENTS[0].id;
}

/** Announce a sponsor crate: its landing cell and contents are fixed right now and shown to the player. @param {BattleState} s @param {FighterState} f @param {import('./sim.js').BattleEvent[]} events */
function announceCrate(s, f, events) {
  const other = foe(s, f);
  const taken = new Set([f.pos, other.pos, ...(s.entities || []).filter((e) => e.kind === 'crate').map((e) => e.pos)]);
  const cells = Array.from({ length: s.stage.width }, (_, i) => i).filter((i) => !taken.has(i));
  if (!cells.length) return;
  const pos = cells[nextInt(s.rng, cells.length)];
  const contents = rollContents(s);
  addEntity(s, 'crate', { ownerId: f.id, pos, landsOn: s.tick + CRATE_FALL_TICKS, landed: false, contents });
  events.push({ type: 'crate', tick: s.tick, attacker: f.id, text: `${contentById(contents).name} lands on cell ${pos}` });
}

/** Change Hype (clamped) and announce a crate for every threshold crossed upward. @param {BattleState} s @param {FighterState} f @param {number} n @param {import('./sim.js').BattleEvent[]} events */
export function addHype(s, f, n, events) {
  if (!hasHype(f) || n === 0) return;
  const cd = f.classData;
  cd.hype = Math.max(0, Math.min(HYPE_MAX, /** @type {number} */ (cd.hype) + n));
  const marks = cd.fourth ? [...CRATE_THRESHOLDS, 20] : CRATE_THRESHOLDS;
  while (/** @type {number} */ (cd.announced) < marks.length && /** @type {number} */ (cd.hype) >= marks[/** @type {number} */ (cd.announced)]) {
    cd.announced = /** @type {number} */ (cd.announced) + 1;
    announceCrate(s, f, events);
  }
  events.push({ type: 'hype', tick: s.tick, attacker: f.id, text: `${n > 0 ? '+' : ''}${n} Hype` });
}

/** Called when a fighter starts a move: placing entities, punting, resource gain, weapon wear, repeat penalty. @param {BattleState} s @param {FighterState} f @param {any} ex @param {import('./sim.js').BattleEvent[]} events */
export function onMoveStart(s, f, ex, events) {
  if (!hasHype(f)) return;
  const cd = f.classData;
  if (ex.classId === 'contestant' && f.lastMoveId === ex.id && cd.repeatOf === ex.id) addHype(s, f, -2, events);
  cd.repeatOf = ex.id;
  cd.blocks = 0;
  if (ex.gain && ex.gain.hype) addHype(s, f, ex.gain.hype, events);
  if (ex.place) {
    const pos = Math.max(0, Math.min(s.stage.width - 1, f.pos + f.facing * ex.place.offset));
    if (ex.place.kind === 'bomb') addEntity(s, 'bomb', { ownerId: f.id, pos, explodeOn: s.tick + ex.total + BOMB_FUSE, damage: 4 });   // the 3-tick fuse starts when the placing move ends
    else addEntity(s, 'tripwire', { ownerId: f.id, pos });
  }
  const w = /** @type {any} */ (cd.weapon);
  if (w && ex.weapon && w.id === ex.id) {
    w.dur -= 1;
    if (w.dur <= 0) { cd.weapon = null; events.push({ type: 'weaponBreak', tick: s.tick, attacker: f.id, text: ex.name }); }
  }
}

/** The punt itself: on the move's first active tick, an adjacent bomb or crate flies forward. @param {BattleState} s @param {FighterState} f @param {any} ex @param {import('./sim.js').BattleEvent[]} events */
export function onActiveTick(s, f, ex, events) {
  if (!ex.punt || !f.action || f.action.tick !== ex.startup + 1 || f.stun) return;
  const from = f.pos + f.facing;
  const ent = (s.entities || []).find((e) => e.pos === from && (e.kind === 'bomb' || (e.kind === 'crate' && e.landed)));
  if (!ent) return;
  const cells = /** @type {any} */ (f.action.params).cells || 2;
  let dest = from;
  for (let i = 0; i < cells; i++) { const n = dest + f.facing; if (n < 0 || n > s.stage.width - 1) break; dest = n; }
  ent.pos = dest;
  events.push({ type: 'punt', tick: s.tick, attacker: f.id, text: ent.kind });
  const target = foe(s, f);
  if (ent.kind === 'crate' && dest === target.pos) {
    target.hp -= 3;
    s.stats[target.id === 'enemy' ? 'damageDealt' : 'damageTaken'] += 3;
    events.push({ type: 'hit', tick: s.tick, attacker: f.id, defender: target.id, moveId: ex.id, damage: 3 });
    s.entities = (s.entities || []).filter((e) => e !== ent);
    if (dest === 0 || dest === s.stage.width - 1) achieve(s, 'wallPancake', events, f.id);
  }
}

/** Hooks for hits landing: Hype for new moves, knockdowns and wall splats. @param {BattleState} s @param {FighterState} a @param {FighterState} d @param {any} ex @param {{knockdown: boolean, splat: boolean}} what @param {import('./sim.js').BattleEvent[]} events */
export function onHitLanded(s, a, d, ex, what, events) {
  if (!hasHype(a)) return;
  const used = /** @type {string[]} */ (a.classData.used);
  if (ex.classId === 'contestant' && !used.includes(ex.id)) { used.push(ex.id); addHype(s, a, 2, events); }
  if (what.knockdown) addHype(s, a, 2, events);
  if (what.splat) addHype(s, a, 3, events);
  a.classData.blocks = 0;
}

/** Too much blocking bores the crowd. @param {BattleState} s @param {FighterState} d @param {import('./sim.js').BattleEvent[]} events */
export function onBlocked(s, d, events) {
  if (!hasHype(d)) return;
  d.classData.blocks = /** @type {number} */ (d.classData.blocks) + 1;
  if (/** @type {number} */ (d.classData.blocks) > 2) { d.classData.blocks = 0; addHype(s, d, -2, events); events.push({ type: 'boring', tick: s.tick, attacker: d.id, text: 'BORING!' }); }
}

/** Opening a crate: apply its contents to the fighter. @param {BattleState} s @param {FighterState} f @param {string} contentsId @param {import('./sim.js').BattleEvent[]} events */
export function applyContents(s, f, contentsId, events) {
  const c = contentById(contentsId);
  const q = /** @type {number} */ (f.classData.quality || 0);
  if (c.kind === 'weapon') f.classData.weapon = { id: c.id, dur: c.dur + q };
  else if (c.kind === 'potion') f.hp = Math.min(f.maxHp, f.hp + c.heal + 2 * q);
  else if (c.kind === 'firecrackers') {
    const other = foe(s, f);
    const dmg = c.damage + q;
    other.hp -= dmg; s.stats[other.id === 'enemy' ? 'damageDealt' : 'damageTaken'] += dmg;
    events.push({ type: 'hit', tick: s.tick, attacker: f.id, defender: other.id, moveId: 'firecrackers', damage: dmg });
  } else if (c.kind === 'button') addEntity(s, 'bomb', { ownerId: f.id, pos: foe(s, f).pos, explodeOn: s.tick + 2, damage: c.damage + q });
  events.push({ type: 'crateOpen', tick: s.tick, attacker: f.id, text: c.name });
}

/** Step 4c each tick: bombs explode, crates land and open, tripwires trip. @param {BattleState} s @param {import('./sim.js').BattleEvent[]} events */
export function tickEntities(s, events) {
  const list = s.entities || [];
  if (!list.length) return;
  const gone = new Set();
  for (const e of list) {
    const owner = /** @type {FighterState} */ (s.fighters.find((f) => f.id === e.ownerId));
    if (e.kind === 'bomb' && s.tick >= e.explodeOn) {
      gone.add(e);
      for (const f of s.fighters) {
        if (f.airTicks > 0 || Math.abs(f.pos - e.pos) > 1) continue;
        f.hp -= e.damage;
        s.stats[f.id === 'enemy' ? 'damageDealt' : 'damageTaken'] += e.damage;
        events.push({ type: 'hazard', tick: s.tick, defender: f.id, damage: e.damage, text: 'bomb' });
        if (f.id !== e.ownerId && owner) {
          addHype(s, owner, 3, events);
          owner.classData.bombHits = /** @type {number} */ (owner.classData.bombHits || 0) + 1;
          if (/** @type {number} */ (owner.classData.bombHits) >= 3) achieve(s, 'bombsAway', events, owner.id);
        }
      }
    } else if (e.kind === 'crate') {
      if (!e.landed && s.tick >= e.landsOn) {
        e.landed = true;
        for (const f of s.fighters) {
          if (f.airTicks > 0 || f.pos !== e.pos) continue;
          f.hp -= 3; s.stats[f.id === 'enemy' ? 'damageDealt' : 'damageTaken'] += 3;
          events.push({ type: 'hazard', tick: s.tick, defender: f.id, damage: 3, text: 'crate' });
        }
      } else if (e.landed) {
        const on = s.fighters.find((f) => f.pos === e.pos && f.airTicks === 0);
        if (on) {
          gone.add(e);
          if (on.id === e.ownerId) applyContents(s, on, e.contents, events);
          else events.push({ type: 'crateSmash', tick: s.tick, defender: on.id, text: contentById(e.contents).name });
        }
      }
    } else if (e.kind === 'tripwire') {
      const t = s.fighters.find((f) => f.id !== e.ownerId && f.pos === e.pos && f.airTicks === 0 && f.posture !== 'down');
      if (t) {
        gone.add(e);
        t.action = null;
        t.stun = { kind: 'knockdown', ticksLeft: TUNING.knockdownTicks, fresh: true };
        t.posture = 'down';
        events.push({ type: 'knockdown', tick: s.tick, defender: t.id });
        events.push({ type: 'trip', tick: s.tick, defender: t.id, text: 'tripwire' });
        if (owner) addHype(s, owner, 2, events);
      }
    }
  }
  if (gone.size) s.entities = list.filter((e) => !gone.has(e));
}

/** At the end of a battle: win at 1 HP. @param {BattleState} s @param {import('./sim.js').BattleEvent[]} events */
export function onBattleEnd(s, events) {
  const p = s.fighters[0];
  if (hasHype(p) && s.result && s.result.winner === 'player' && p.hp === 1) achieve(s, 'fashionVictim', events, p.id);
}

export { WEAPONS };
