// @ts-check
// Home-base progression (spec 8): Embers, Hearth purchases, unlocked moves, the bestiary, lifetime stats and run history.
// Pure: every function takes the meta object and changes it in place; saving is the caller's job.
import { UPGRADES, MOVE_UNLOCK_COST, STARTER_UNLOCKS, SMITH_MOVES } from '../data/hearth.js';
import { FIGHTER_MOVES, FIGHTER_START_LOADOUT } from '../data/moves.fighter.js';
import { TUNING } from '../data/tuning.js';

/**
 * @typedef {Object} Meta
 * @property {number} embers
 * @property {Record<string, number>} upgrades       tier bought per upgrade id
 * @property {string[]} unlockedMoves                pool moves that may appear in runs
 * @property {Record<string, {seen: number, killed: number}>} bestiary
 * @property {{runs: number, wins: number, deaths: number, fights: number, bestFloor: number, embersEarned: number}} stats
 * @property {{seed: string, won: boolean, floors: number, embers: number}[]} history
 * @property {string[]|null} startLoadout            the chosen starting loadout, or null for the default
 */

/** @returns {Meta} */
export function createMeta() {
  return {
    embers: 0, upgrades: {}, unlockedMoves: [...STARTER_UNLOCKS], bestiary: {},
    stats: { runs: 0, wins: 0, deaths: 0, fights: 0, bestFloor: 0, embersEarned: 0 }, history: [], startLoadout: null,
  };
}

/** @param {Meta} m @param {string} id */
export const tierOf = (m, id) => m.upgrades[id] || 0;

/** The cost of the next tier of an upgrade, or null when maxed. @param {Meta} m @param {string} id */
export function nextCost(m, id) {
  const u = UPGRADES.find((x) => x.id === id);
  if (!u) return null;
  const t = tierOf(m, id);
  return t < u.costs.length ? u.costs[t] : null;
}

/** Buy the next tier of an upgrade. @param {Meta} m @param {string} id */
export function buyUpgrade(m, id) {
  const c = nextCost(m, id);
  if (c === null || m.embers < c) return false;
  m.embers -= c;
  m.upgrades[id] = tierOf(m, id) + 1;
  return true;
}

/** Embers to unlock a move at the Weaponsmith, or null when it cannot be sold. @param {string} id */
export const moveCost = (id) => (SMITH_MOVES.includes(id) ? MOVE_UNLOCK_COST[/** @type {'common'} */ (FIGHTER_MOVES[id].rarity)] : null);

/** @param {Meta} m @param {string} id */
export function unlockMove(m, id) {
  const c = moveCost(id);
  if (c === null || m.unlockedMoves.includes(id) || m.embers < c) return false;
  m.embers -= c;
  m.unlockedMoves.push(id);
  return true;
}

/** Moves the player may put in a starting loadout: the starting kit plus every unlocked move. @param {Meta} m */
export const startPool = (m) => [...FIGHTER_START_LOADOUT, ...m.unlockedMoves];

/** The starting loadout for a new run (validated against what is unlocked). @param {Meta} m */
export function startingLoadout(m) {
  const slots = TUNING.player.loadoutSlots + tierOf(m, 'slots');
  const pool = startPool(m);
  const chosen = (m.startLoadout || FIGHTER_START_LOADOUT).filter((id, i, a) => pool.includes(id) && a.indexOf(id) === i).slice(0, slots);
  return chosen.length ? chosen : [...FIGHTER_START_LOADOUT];
}

/** Save a chosen starting loadout. Returns false if it is empty, too long or uses a locked move. @param {Meta} m @param {string[]} ids */
export function setStartLoadout(m, ids) {
  const uniq = [...new Set(ids)];
  const slots = TUNING.player.loadoutSlots + tierOf(m, 'slots');
  if (!uniq.length || uniq.length > slots || !uniq.every((id) => startPool(m).includes(id))) return false;
  m.startLoadout = uniq;
  return true;
}

/** The numbers every new run starts from, after Hearth upgrades. @param {Meta} m */
export function bonuses(m) {
  return {
    hp: TUNING.player.maxHp + 3 * tierOf(m, 'yardHp'),
    stamina: TUNING.player.startStamina + tierOf(m, 'yardStamina'),
    guard: TUNING.player.maxGuard + tierOf(m, 'yardGuard'),
    slots: TUNING.player.loadoutSlots + tierOf(m, 'slots'),
    restPct: 0.3 + 0.1 * tierOf(m, 'restHeal'),
    extraOption: tierOf(m, 'extraOption'),
    startCharm: tierOf(m, 'qmCharm') > 0,
    startGold: tierOf(m, 'qmGold') > 0 ? 25 : 0,
    locked: SMITH_MOVES.filter((id) => !m.unlockedMoves.includes(id)),
  };
}

/**
 * Bank a finished run: Embers (victory or defeat), first-kill bonuses, the bestiary, stats and history. Safe to call twice.
 * @param {Meta} m @param {{seed: string, over: null|{won: boolean, embers: number}, stats: {fights: number, floors: number}, killed?: string[], seen?: string[], banked?: boolean}} run
 */
export function bankRun(m, run) {
  if (!run.over || run.banked) return 0;
  run.banked = true;
  let gain = run.over.embers;
  for (const id of new Set(run.killed || [])) {
    const e = m.bestiary[id] || (m.bestiary[id] = { seen: 0, killed: 0 });
    if (e.killed === 0) gain += 3;
    e.killed += 1;
  }
  for (const id of new Set(run.seen || [])) { const e = m.bestiary[id] || (m.bestiary[id] = { seen: 0, killed: 0 }); e.seen += 1; }
  m.embers += gain;
  m.stats.runs += 1;
  m.stats.embersEarned += gain;
  m.stats.fights += run.stats.fights;
  m.stats.bestFloor = Math.max(m.stats.bestFloor, run.stats.floors);
  if (run.over.won) m.stats.wins += 1; else m.stats.deaths += 1;
  m.history.unshift({ seed: run.seed, won: run.over.won, floors: run.stats.floors, embers: gain });
  m.history = m.history.slice(0, 20);
  return gain;
}
