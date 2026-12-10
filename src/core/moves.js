// @ts-check
// Move lookup, parameter expansion and upgrades (spec 4.1, 4.3). Pure.
import { CORE_MOVES } from '../data/moves.core.js';
import { FIGHTER_MOVES } from '../data/moves.fighter.js';
import { ASCENDANT_MOVES, applyForm } from '../data/moves.ascendant.js';
import { CONTESTANT_MOVES, WEAPONS } from '../data/moves.contestant.js';
import { DUELIST_MOVES } from '../data/moves.duelist.js';
import { ROGUE_MOVES } from '../data/moves.rogue.js';
import * as Rogue from './rogue.js';
import { CARDS, cardMove } from '../data/cards.js';
import * as Duelist from './duelist.js';

/** A player-class move by id (ids are unique across classes). Looked up live so tests may add moves. @param {string} id @returns {MoveDef|undefined} */
/** A card seen as a plain move-like record (for reward screens and lists). @param {string} id */
const cardLike = (id) => (CARDS[id] ? /** @type {any} */ ({ id, name: CARDS[id].name, text: CARDS[id].text, cost: CARDS[id].cost, rarity: CARDS[id].rarity, startup: 2, active: 1, recovery: 2, hit: null, upgrades: [], tags: [], classId: 'duelist', isCard: true }) : undefined);
const plainMove = (id) => FIGHTER_MOVES[id] || /** @type {any} */ (VALES_GAMBIT)[id] || ASCENDANT_MOVES[id] || ROGUE_MOVES[id] || CONTESTANT_MOVES[id] || /** @type {any} */ (WEAPONS)[id] || /** @type {any} */ (DUELIST_MOVES)[id] || cardLike(id);
export const playerMove = (/** @type {string} */ id) => (id.startsWith('fz:') ? fusedFromId(id, plainMove) : plainMove(id));
import { ENEMIES } from '../data/enemies.act1.js';
import { VALES_GAMBIT } from '../data/rival.js';
import { fusedFromId } from './fusion.js';

/** @typedef {import('./types.js').MoveDef} MoveDef */
/** @typedef {import('./types.js').FighterState} FighterState */

/** Is this id an enemy definition? @param {string} defId */
export const isEnemyDef = (defId) => Object.prototype.hasOwnProperty.call(ENEMIES, defId);

/** Apply upgrade levels (small diffs) to a move. @param {MoveDef} def @param {number} level */
export function applyUpgrades(def, level) {
  if (!level || !def.upgrades) return def;
  let out = { ...def, hit: def.hit ? { ...def.hit } : null };
  for (let i = 0; i < Math.min(level, def.upgrades.length); i++) {
    const diff = /** @type {any} */ (def.upgrades[i]);
    const { hit, ...rest } = diff;
    out = { ...out, ...rest, hit: out.hit && hit ? { ...out.hit, ...hit } : out.hit };
  }
  return out;
}

/** Which boss phase an enemy is in (0 = the first): the number of `phases` whose HP threshold it has reached. @param {any} def @param {FighterState} f */
/** An enemy's phases, plus its Heat 7 `heatPhase` when that modifier is on. @param {any} def @param {FighterState} f @returns {any[]} */
export function phasesOf(def, f) {
  const base = def.phases || [];
  const heat = f.classData && /** @type {any} */ (f.classData).heat;
  return heat && heat.thirdPhase && def.heatPhase ? [...base, def.heatPhase] : base;
}

export function phaseIndex(def, f) {
  let idx = 0;
  phasesOf(def, f).forEach((/** @type {any} */ p, /** @type {number} */ i) => { if (f.hp * 100 <= p.atHpPct * f.maxHp) idx = i + 1; });
  return idx;
}

/** The move definition a fighter uses for `moveId`, or null if it has no such move. @param {FighterState} f @param {string} moveId @returns {MoveDef|null} */
export function getMoveDef(f, moveId) {
  if (CORE_MOVES[moveId]) return CORE_MOVES[moveId];
  if (isEnemyDef(f.defId)) {
    const d = ENEMIES[f.defId];
    const m = d.moves.find((x) => x.id === moveId);
    if (!m) return null;
    const idx = phaseIndex(d, f);
    const ov = idx > 0 ? phasesOf(d, f)[idx - 1].moveOverrides : null;
    let out = ov && ov[moveId] ? { ...m, ...ov[moveId] } : m;
    const heat = f.classData && /** @type {any} */ (f.classData).heat;
    if (heat) {
      if (heat.strike && out.hit) out = { ...out, hit: { ...out.hit, damage: out.hit.damage + heat.strike } };
      if (heat.armorMove === moveId) out = { ...out, armor: Math.max(1, out.armor || 0) };
    }
    return out;
  }
  if (moveId.startsWith('card:')) return CARDS[moveId.slice(5)] ? /** @type {any} */ (cardMove(moveId.slice(5))) : null;
  const m = playerMove(moveId);
  if (!m) return null;
  if (moveId === 'scarab' && Array.isArray(f.classData && f.classData.deck)) return /** @type {any} */ ({ ...m, params: [{ key: 'card', options: [...new Set(/** @type {string[]} */ (f.classData.deck))].sort() }] });
  return Rogue.applyDice(applyForm(applyUpgrades(m, (f.upgrades && f.upgrades[moveId]) || 0), /** @type {any} */ (f.classData || {}).form), f);
}

/** Can this fighter use this move at all (core, its loadout, or its enemy move list)? @param {FighterState} f @param {string} moveId */
export function ownsMove(f, moveId) {
  if (CORE_MOVES[moveId]) return true;
  if (isEnemyDef(f.defId)) return ENEMIES[f.defId].moves.some((x) => x.id === moveId);
  if (moveId.startsWith('card:')) return !!(f.classData && Array.isArray(f.classData.hand) && /** @type {string[]} */ (f.classData.hand).includes(moveId.slice(5)));
  return f.loadout.includes(moveId) || !!(f.classData && /** @type {any} */ (f.classData).weapon && /** @type {any} */ (f.classData).weapon.id === moveId);
}

/** Default value for each param of a move. @param {MoveDef} def */
export function defaultParams(def) {
  /** @type {Record<string, any>} */
  const p = {};
  for (const prm of def.params || []) p[prm.key] = prm.options[0];
  return p;
}

/**
 * @typedef {MoveDef & { total: number }} ExpandedMove
 */

/** Resolve player-chosen params into a concrete move: timings, motion, posture. @param {MoveDef} def @param {Object} [params] @returns {ExpandedMove} */
export function expandMove(def, params = {}) {
  const p = { ...defaultParams(def), ...params };
  let { startup, active, recovery, motion, posture } = def;
  switch (def.paramKind) {
    case 'hold': startup = 0; active = 0; recovery = p.duration; break;
    case 'step': motion = [p.dir === 'back' ? -1 : 1]; break;
    case 'guard': startup = 0; active = p.duration; recovery = 0; posture = p.stance === 'crouch' ? 'crouch' : 'stand'; break;
    case 'dir': motion = motion.map((m) => (p.dir === 'back' ? -m : m)); break;
    case 'vault': motion = p.cells >= 2 ? [1, 1] : p.cells === 1 ? [1] : []; break;
    case 'throw': break;
    case 'charge': startup = p.charge; break;
    case 'cells2': break;
    default: break;
  }
  let hit = def.hit;
  if (def.paramKind === 'charge' && hit) hit = { ...hit, damage: /** @type {any} */ (def).perCharge * p.charge + (hit.damage - 4) };
  return { ...def, hit, startup, active, recovery, motion, posture, total: startup + active + recovery };
}

/** 'startup' | 'active' | 'recovery' for a 1-based tick within an expanded move. @param {ExpandedMove} ex @param {number} tick */
export function phaseOf(ex, tick) {
  if (tick <= ex.startup) return 'startup';
  if (tick <= ex.startup + ex.active) return 'active';
  return 'recovery';
}

/** Why a fighter cannot use a move right now (Ki, form, stamina, Ankhs, repeat), or null if it can. @param {FighterState} f @param {MoveDef} def @param {import('./types.js').BattleState} [s] @param {any} [params] @returns {string|null} */
export function moveBlocker(f, def, s, params) {
  const d = /** @type {any} */ (def);
  if (d.requiresForm && /** @type {any} */ (f.classData || {}).form !== d.requiresForm) return `needs the ${d.requiresForm} form`;
  if (d.kiCost && (/** @type {any} */ (f.classData || {}).ki || 0) < d.kiCost) return `needs ${d.kiCost} Ki`;
  if (d.form && /** @type {any} */ (f.classData || {}).form === d.form) return 'already in this form';
  if (def.tags.includes('noRepeat') && f.lastMoveId === def.id) return "can't be used twice in a row";
  if (f.usesStamina && def.cost > f.stamina) return `needs ${def.cost} stamina`;
  return Rogue.blocker(f, d) || Duelist.blocker(f, d, s, params);
}
