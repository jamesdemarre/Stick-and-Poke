// @ts-check
// Create and clone battle state (spec 3.2, 18.0). State is plain JSON.
import { registerRival } from './rival.js';
import { createRng } from './rng.js';
import { TUNING } from '../data/tuning.js';
import { ENEMIES } from '../data/enemies.act1.js';
import { FIGHTER_START_LOADOUT } from '../data/moves.fighter.js';
import { isEnemyDef } from './moves.js';
import { CLASS_BASE } from '../data/moves.ascendant.js';
import { initHype, applyContents } from './contestant.js';
import { setupDeck } from './duelist.js';
import { setupDice } from './rogue.js';
import { STARTER_DECKS } from '../data/cards.js';
import { DUELIST_LOADOUT, DUELIST_BASE } from '../data/moves.duelist.js';
/** @param {string} id */
const def_wary = (id) => !!(ENEMIES[id] && /** @type {any} */ (ENEMIES[id]).passives && /** @type {any} */ (ENEMIES[id]).passives.wary);
import { applyCharmStats } from '../data/charms.js';

/** @typedef {import('./types.js').FighterState} FighterState */
/** @typedef {import('./types.js').BattleState} BattleState */

/**
 * @typedef {Object} SideSetup
 * @property {string} defId                 'fighter' (a class) or an enemy id
 * @property {'human'|'ai'} [controller]
 * @property {string[]} [loadout]
 * @property {Object<string,number>} [upgrades]
 * @property {number} [hp]                 max HP for enemies; for the player the base max HP
 * @property {number} [curHp]              current HP when it differs from the max (a run carries HP between fights)
 * @property {number} [pos]
 * @property {number} [stamina]
 * @property {number} [maxGuard]            overrides the base max guard (Hearth upgrades)
 * @property {string[]} [charms]            starting-stat charms (data/charms.js)
 * @property {string[]} [deck]              the Duelist's deck (card ids)
 * @property {string[]} [startItems]       Sponsor Offers: crate contents applied at the start of the fight
 * @property {{quality?: number, fourth?: boolean}} [sponsor]  Sponsor Deals from the Hearth
 * @property {boolean} [tailTraining]       the Ascendant's grab weakness is removed
 */

/** @param {'player'|'enemy'} id @param {SideSetup} s @param {1|-1} facing @param {number} defaultPos @returns {FighterState} */
function makeFighter(id, s, facing, defaultPos) {
  const enemy = isEnemyDef(s.defId);
  const def = enemy ? ENEMIES[s.defId] : null;
  const usesStamina0 = !enemy;
  const c = applyCharmStats({ maxHp: s.hp ?? (def ? def.hp : (CLASS_BASE[s.defId] || (s.defId === 'duelist' ? DUELIST_BASE : TUNING.player)).maxHp), maxGuard: s.maxGuard ?? (def ? def.guard : (CLASS_BASE[s.defId] || (s.defId === 'duelist' ? DUELIST_BASE : TUNING.player)).maxGuard), maxStamina: usesStamina0 ? (s.maxStamina ?? TUNING.player.maxStamina) : 0, stamina: usesStamina0 ? (s.stamina ?? TUNING.player.startStamina) : 0 }, usesStamina0 ? s.charms : []);
  const maxHp = c.maxHp;
  const curHp = Math.min(maxHp, s.curHp ?? maxHp);
  const maxGuard = c.maxGuard;
  const controller = s.controller || (id === 'player' ? 'human' : 'ai');
  const usesStamina = !enemy;
  return {
    id, defId: s.defId, controller, usesStamina,
    pos: s.pos ?? (def && /** @type {any} */ (def).startPos) ?? defaultPos, facing,
    hp: curHp, maxHp,
    stamina: c.stamina,
    maxStamina: c.maxStamina,
    guard: maxGuard, maxGuard,
    posture: 'stand', action: null, stun: null, airTicks: 0, queued: null,
    comboHitsTaken: 0, ticksOutOfHitstun: 0, wallSplatUsed: false, staminaTicks: 0, guardTicks: 0,
    statuses: {}, classData: s.defId === 'duelist' ? {} : s.defId === 'contestant' ? initHype(s.sponsor) : s.defId === 'ascendant' ? { ki: 0, form: 'base', kiTicks: 0, drain: 0, tailWeak: !s.tailTraining } : {},
    charms: usesStamina ? [...(s.charms || [])] : [],
    loadout: enemy ? [] : [...(s.loadout || (s.defId === 'duelist' ? DUELIST_LOADOUT : FIGHTER_START_LOADOUT))],
    upgrades: { ...(s.upgrades || {}) },
    lastMoveId: null, lastDir: facing, freeTick: 1, wasFree: true,
  };
}

/**
 * Create a battle from a complete, self-contained setup (spec 18.0).
 * @param {{ seed: string|number, mode?: 'single'|'versus', stage?: BattleState['stage'], player: SideSetup, enemy: SideSetup }} setup
 * @returns {BattleState}
 */
export function createBattle(setup) {
  if (setup.enemy.rivalDef) registerRival(setup.enemy.rivalDef);
  const stage = structuredClone(setup.stage || TUNING.defaultStage);
  if (stage.stageId && !stage.wallHp) stage.wallHp = { left: 3, right: 3 };
  const st = {
    setup: JSON.parse(JSON.stringify(setup)),   // kept so any battle can be turned into a replay (spec 18.3)
    tick: 0, turn: 0, mode: setup.mode || 'single', rng: createRng(setup.seed), stage,
    fighters: [makeFighter('player', setup.player, 1, TUNING.playerStart), makeFighter('enemy', setup.enemy, -1, TUNING.enemyStart)],
    projectiles: [], hazards: [], entities: [], achieved: [], choiceLog: [], stats: { damageDealt: 0, damageTaken: 0 }, exchangeStart: 1, result: null,
  };
  if (setup.player.defId === 'rogue') setupDice(st, st.fighters[0]);
  if (setup.player.defId === 'duelist') setupDeck(st, st.fighters[0], setup.player.deck || STARTER_DECKS.aggressive.cards);
  if (def_wary(setup.enemy.defId)) st.fighters[1].classData.wary = true;
  if (setup.enemy.heat) st.fighters[1].classData.heat = { ...setup.enemy.heat };
  for (const id of setup.player.startItems || []) applyContents(st, st.fighters[0], id, []);   // Sponsor Offers bought in the last shop
  return st;
}

/** Deep copy of a state. States are plain JSON, so this is exact. @template T @param {T} state @returns {T} */
export function cloneState(state) {
  return structuredClone(state);
}
