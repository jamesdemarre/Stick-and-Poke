// @ts-check
// Class hooks for the card fighter (spec 9.4, 9.8): the hand and deck, Ankhs, guardians as board entities with roles and
// schedules, Offerings, Command, snares, wary enemies and The Scarab Stirs. All of it is plain data on the battle state and
// runs inside the one simulation, so previews match real turns. Battle code never checks a class id: it calls these hooks,
// which do nothing for a fighter without `classData.deck`.
import { nextInt } from './rng.js';
import { CARDS, ANKH_MAX, HAND_MAX, GUARDIAN_MAX, START_HAND, cardMove } from '../data/cards.js';
import { TUNING } from '../data/tuning.js';

/** @typedef {import('./types.js').BattleState} BattleState */
/** @typedef {import('./types.js').FighterState} FighterState */
/** @typedef {import('./sim.js').BattleEvent} BattleEvent */

/** @param {BattleState} s @param {FighterState} f */
const foe = (s, f) => (s.fighters[0] === f ? s.fighters[1] : s.fighters[0]);
/** @param {FighterState} f */
export const hasDeck = (f) => Array.isArray(f.classData.deck);
/** @param {BattleState} s @param {FighterState} f */
export const guardians = (s, f) => (s.entities || []).filter((e) => e.kind === 'guardian' && e.ownerId === f.id);

/** Seeded shuffle (Fisher-Yates through the battle's RNG). @template T @param {BattleState} s @param {T[]} arr @returns {T[]} */
function shuffle(s, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = nextInt(s.rng, i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Build the deck, shuffle it and draw the opening hand. @param {BattleState} s @param {FighterState} f @param {string[]} deckIds */
export function setupDeck(s, f, deckIds) {
  const cd = f.classData;
  cd.deck = shuffle(s, deckIds.filter((id) => CARDS[id]));
  cd.hand = []; cd.discard = []; cd.exiled = []; cd.fallen = [];
  cd.ankh = 0; cd.ankhTicks = 0; cd.drawTicks = 0; cd.scarabUsed = false;
  draw(s, f, START_HAND, []);
}

/** Draw n cards (reshuffling the discard pile when the deck runs out; the hand holds at most 7). @param {BattleState} s @param {FighterState} f @param {number} n @param {BattleEvent[]} events */
export function draw(s, f, n, events) {
  const cd = f.classData;
  for (let i = 0; i < n; i++) {
    if (/** @type {string[]} */ (cd.hand).length >= HAND_MAX) break;
    if (!/** @type {string[]} */ (cd.deck).length && /** @type {string[]} */ (cd.discard).length) { cd.deck = shuffle(s, /** @type {string[]} */ (cd.discard)); cd.discard = []; }
    const top = /** @type {string[]} */ (cd.deck).shift();
    if (top === undefined) break;
    /** @type {string[]} */ (cd.hand).push(top);
  }
}

/** Per-tick resources: +1 Ankh every 2 ticks, a card every 4 ticks (tick-based, never per decision). @param {BattleState} s @param {FighterState} f @param {BattleEvent[]} events */
export function tick(s, f, events) {
  if (!hasDeck(f)) return;
  const cd = f.classData;
  cd.ankhTicks = /** @type {number} */ (cd.ankhTicks) + 1;
  if (/** @type {number} */ (cd.ankhTicks) >= 2) { cd.ankhTicks = 0; cd.ankh = Math.min(ANKH_MAX, /** @type {number} */ (cd.ankh) + 1); }
  cd.drawTicks = /** @type {number} */ (cd.drawTicks) + 1;
  if (/** @type {number} */ (cd.drawTicks) >= 4) { cd.drawTicks = 0; draw(s, f, 1, events); }
}

/** @param {BattleState} s @param {number} pos */
const occupied = (s, pos) => s.fighters.some((x) => x.pos === pos) || (s.entities || []).some((e) => e.pos === pos && e.kind !== 'tripwire');

/** The reason a Duelist move cannot be played now, or null. @param {FighterState} f @param {any} def @param {BattleState} [s] @param {any} [params] */
export function blocker(f, def, s, params) {
  const cd = f.classData;
  if (!hasDeck(f)) return null;
  if (def.ankhCost && /** @type {number} */ (cd.ankh) < def.ankhCost) return `needs ${def.ankhCost} Ankh${def.ankhCost > 1 ? 's' : ''}`;
  if (def.scarab) {
    if (cd.scarabUsed) return 'already used this fight';
    if (/** @type {string[]} */ (cd.hand).length) return 'only with an empty hand';
    if (!/** @type {string[]} */ (cd.deck).length) return 'the deck is empty';
  }
  if (!s) return null;
  const gs = guardians(s, f);
  if (def.command) {
    const idx = params && params.guardian !== undefined ? params.guardian : 0;
    if (!gs[idx]) return 'no such guardian';
  }
  if (def.card) {
    const c = CARDS[def.card];
    if (c.type === 'guardian') {
      const offer = c.offer || 0;
      if (gs.length < offer) return `needs ${offer} guardian${offer > 1 ? 's' : ''} to offer`;
      if (gs.length - offer >= GUARDIAN_MAX) return `only ${GUARDIAN_MAX} guardians at once`;
    }
    if (c.type === 'guardian' || c.type === 'snare') {
      const off = (params && params.offset) || 1;
      const pos = f.pos + f.facing * off;
      if (pos < 0 || pos > s.stage.width - 1) return 'off the board';
      if (occupied(s, pos)) return 'that cell is taken';
    }
    if (c.effect && c.effect.kind === 'returnGuardian' && !/** @type {string[]} */ (cd.fallen).length) return 'no fallen guardian';
    if (c.effect && c.effect.kind === 'swap' && !gs.length) return 'no guardian to swap with';
  }
  return null;
}

/** The real cost is paid when the card is chosen (like stamina): Ankhs, the card leaves the hand, Offerings are removed. @param {BattleState} s @param {FighterState} f @param {any} def @param {BattleEvent[]} events */
export function pay(s, f, def, events) {
  if (!hasDeck(f)) return;
  const cd = f.classData;
  if (def.ankhCost) cd.ankh = /** @type {number} */ (cd.ankh) - def.ankhCost;
  if (def.scarab) cd.scarabUsed = true;
  if (def.card) {
    const hand = /** @type {string[]} */ (cd.hand);
    const i = hand.indexOf(def.card);
    if (i >= 0) hand.splice(i, 1);
    const c = CARDS[def.card];
    if (c.exile) /** @type {string[]} */ (cd.exiled).push(def.card); else /** @type {string[]} */ (cd.discard).push(def.card);
    for (let k = 0; k < (c.offer || 0); k++) {
      const gs = guardians(s, f).sort((a, b) => a.hp - b.hp || a.id - b.id);
      if (gs[0]) { destroy(s, gs[0], events); events.push({ type: 'offering', tick: s.tick, attacker: f.id, text: CARDS[gs[0].cardId].name }); }
    }
  }
}

/** Remove a guardian; its card is remembered for Tomb Echo. @param {BattleState} s @param {any} g @param {BattleEvent[]} events */
function destroy(s, g, events) {
  s.entities = (s.entities || []).filter((e) => e !== g);
  const owner = s.fighters.find((x) => x.id === g.ownerId);
  if (owner) /** @type {string[]} */ (owner.classData.fallen).push(g.cardId);
  events.push({ type: 'guardianDown', tick: s.tick, defender: g.ownerId, text: CARDS[g.cardId].name });
}

/** @param {BattleState} s @param {FighterState} f @param {any} g @param {BattleEvent[]} events */
function strike(s, f, g, events) {
  const target = foe(s, f);
  target.hp -= g.power;
  s.stats[target.id === 'enemy' ? 'damageDealt' : 'damageTaken'] += g.power;
  events.push({ type: 'hit', tick: s.tick, attacker: f.id, defender: target.id, moveId: `card:${g.cardId}`, damage: g.power });
}

/** @param {BattleState} s @param {FighterState} f @param {any} g @param {BattleEvent[]} events */
function pulse(s, f, g, events) {
  const p = CARDS[g.cardId].pulse || {};
  if (p.ankh) f.classData.ankh = Math.min(ANKH_MAX, /** @type {number} */ (f.classData.ankh) + p.ankh);
  if (p.heal) f.hp = Math.min(f.maxHp, f.hp + p.heal);
  if (p.draw) draw(s, f, p.draw, events);
  events.push({ type: 'pulse', tick: s.tick, attacker: f.id, text: CARDS[g.cardId].name });
}

/** Command and the Scarab's search happen as the move starts or goes active. @param {BattleState} s @param {FighterState} f @param {any} ex @param {BattleEvent[]} events */
export function onMoveStart(s, f, ex, events) {
  if (!hasDeck(f)) return;
  if (ex.command) {
    const g = guardians(s, f)[/** @type {any} */ (f.action).params.guardian || 0];
    if (!g) return;
    const c = CARDS[g.cardId];
    if (c.role === 'striker') { if (Math.abs(foe(s, f).pos - g.pos) <= (c.reach || 1)) strike(s, f, g, events); g.nextAct = s.tick + (c.every || 4); }
    else if (c.role === 'bulwark') { const to = g.pos + Math.sign(foe(s, f).pos - g.pos); if (!occupied(s, to) && to >= 0 && to < s.stage.width) g.pos = to; }
    else { pulse(s, f, g, events); g.nextAct = s.tick + (c.every || 4); }
  }
}

/** A card resolves on its first active tick. @param {BattleState} s @param {FighterState} f @param {any} ex @param {BattleEvent[]} events */
export function onActiveTick(s, f, ex, events) {
  if (!hasDeck(f) || !f.action || f.stun || f.action.tick !== ex.startup + 1) return;
  const params = /** @type {any} */ (f.action.params);
  if (ex.scarab) {
    const deck = /** @type {string[]} */ (f.classData.deck);
    const i = deck.indexOf(params.card);
    if (i >= 0) { deck.splice(i, 1); /** @type {string[]} */ (f.classData.hand).push(params.card); }
    events.push({ type: 'scarab', tick: s.tick, attacker: f.id, text: 'THE SCARAB STIRS' });
    return;
  }
  if (!ex.card) return;
  const c = CARDS[ex.card];
  const pos = f.pos + f.facing * (params.offset || 1);
  if (c.type === 'guardian') {
    if (pos < 0 || pos > s.stage.width - 1 || occupied(s, pos)) { events.push({ type: 'fizzle', tick: s.tick, attacker: f.id, text: c.name }); return; }
    const id = (s.nextEntityId = (s.nextEntityId || 0) + 1);
    (s.entities ||= []).push(/** @type {any} */ ({ id, kind: 'guardian', ownerId: f.id, pos, hp: c.toughness, maxHp: c.toughness, power: c.power || 0, role: c.role, cardId: c.id, every: c.every || 0, reach: c.reach || 1, nextAct: s.tick + (c.every || 4), blocksMovement: true }));
    events.push({ type: 'summon', tick: s.tick, attacker: f.id, text: c.name });
  } else if (c.type === 'snare') {
    if (pos < 0 || pos > s.stage.width - 1 || occupied(s, pos)) { events.push({ type: 'fizzle', tick: s.tick, attacker: f.id, text: c.name }); return; }
    const id = (s.nextEntityId = (s.nextEntityId || 0) + 1);
    (s.entities ||= []).push(/** @type {any} */ ({ id, kind: 'snare', ownerId: f.id, pos, hp: 1, cardId: c.id }));
    events.push({ type: 'snareSet', tick: s.tick, attacker: f.id, text: 'a snare is set' });
  } else if (c.effect) {
    const e = c.effect, other = foe(s, f);
    if (e.kind === 'push') {
      const dir = other.pos >= f.pos ? 1 : -1;
      for (let i = 0; i < e.cells; i++) { const n = other.pos + dir; if (n < 0 || n > s.stage.width - 1 || n === f.pos || (s.entities || []).some((g) => g.kind === 'guardian' && g.pos === n)) break; other.pos = n; }
    } else if (e.kind === 'draw') draw(s, f, e.n, events);
    else if (e.kind === 'heal') f.hp = Math.min(f.maxHp, f.hp + e.n);
    else if (e.kind === 'healDraw') { f.hp = Math.min(f.maxHp, f.hp + e.heal); draw(s, f, e.n, events); }
    else if (e.kind === 'ankh') f.classData.ankh = Math.min(ANKH_MAX, /** @type {number} */ (f.classData.ankh) + e.n);
    else if (e.kind === 'returnGuardian') { const id = /** @type {string[]} */ (f.classData.fallen).pop(); if (id && /** @type {string[]} */ (f.classData.hand).length < HAND_MAX) /** @type {string[]} */ (f.classData.hand).push(id); }
    else if (e.kind === 'swap') {
      const g = guardians(s, f).sort((a, b) => Math.abs(a.pos - f.pos) - Math.abs(b.pos - f.pos))[0];
      if (g) { const t = f.pos; f.pos = g.pos; g.pos = t; }
    }
  }
}

/** Guardians act on their schedules; snares spring. @param {BattleState} s @param {BattleEvent[]} events */
export function tickEntities(s, events) {
  const list = s.entities || [];
  for (const g of list.filter((e) => e.kind === 'guardian')) {
    const owner = /** @type {FighterState} */ (s.fighters.find((x) => x.id === g.ownerId));
    if (s.tick < g.nextAct) continue;
    if (g.role === 'striker') {
      if (Math.abs(foe(s, owner).pos - g.pos) <= g.reach) { strike(s, owner, g, events); g.nextAct = s.tick + g.every; }
    } else if (g.role === 'totem') { pulse(s, owner, g, events); g.nextAct = s.tick + g.every; }
  }
  for (const e of list.filter((x) => x.kind === 'snare')) {
    const t = s.fighters.find((x) => x.id !== e.ownerId && x.pos === e.pos && x.airTicks === 0 && x.posture !== 'down');
    if (!t) continue;
    const fx = /** @type {any} */ (CARDS[e.cardId].effect);
    s.entities = (s.entities || []).filter((x) => x !== e);
    if (fx.kind === 'root' || fx.kind === 'damageRoot') { t.action = null; t.stun = { kind: 'hit', ticksLeft: fx.ticks, fresh: true }; }
    if (fx.kind === 'damage' || fx.kind === 'damageRoot') { t.hp -= fx.n; s.stats[t.id === 'enemy' ? 'damageDealt' : 'damageTaken'] += fx.n; }
    if (fx.kind === 'cancel') t.statuses.cancelNext = 1;
    if (fx.kind === 'guardLoss') t.guard = Math.max(0, t.guard - fx.n);
    if (fx.kind === 'knockdown') { t.action = null; t.stun = { kind: 'knockdown', ticksLeft: TUNING.knockdownTicks, fresh: true }; t.posture = 'down'; }
    events.push({ type: 'snare', tick: s.tick, defender: t.id, text: CARDS[e.cardId].name });
  }
}

/** An enemy move that starts under Mummy's Wrap is cancelled. @param {FighterState} f @param {any} ex @param {BattleState} s @param {BattleEvent[]} events */
export function onEnemyMoveStart(f, ex, s, events) {
  if (f.statuses.cancelNext && ex.kind === 'strike') {
    delete f.statuses.cancelNext;
    f.action = null;
    events.push({ type: 'snareCancel', tick: s.tick, defender: f.id, text: "Mummy's Wrap" });
    return true;
  }
  return false;
}

/** Guardians block the enemy's walking; wary enemies refuse to step on a snare. @param {BattleState} s @param {FighterState} mover @param {number} target */
export function blocksMove(s, mover, target) {
  if (mover.airTicks > 0) return false;
  const wary = /** @type {any} */ (mover.classData).wary;
  return (s.entities || []).some((e) => e.pos === target && e.ownerId !== mover.id && (e.kind === 'guardian' || (e.kind === 'snare' && wary)));
}

/** A Bulwark takes a melee hit or projectile meant for its owner if it stands between. Returns true if absorbed. @param {BattleState} s @param {FighterState} attacker @param {FighterState} defender @param {number} dmg @param {BattleEvent[]} events @param {number} [atPos] */
export function intercept(s, attacker, defender, dmg, events, atPos) {
  const lo = Math.min(attacker.pos, defender.pos), hi = Math.max(attacker.pos, defender.pos);
  const g = (s.entities || [])
    .filter((e) => e.kind === 'guardian' && e.role === 'bulwark' && e.ownerId === defender.id && (atPos !== undefined ? e.pos === atPos : e.pos > lo && e.pos < hi))
    .sort((a, b) => Math.abs(a.pos - attacker.pos) - Math.abs(b.pos - attacker.pos))[0];
  if (!g) return false;
  g.hp -= Math.max(1, dmg);
  events.push({ type: 'guardianHit', tick: s.tick, attacker: attacker.id, defender: defender.id, damage: dmg, text: CARDS[g.cardId].name });
  if (g.hp <= 0) destroy(s, g, events);
  return true;
}

export { cardMove };
