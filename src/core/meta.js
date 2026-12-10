// @ts-check
// Home-base progression (spec 8): Embers, Hearth purchases, unlocked moves, the bestiary, lifetime stats and run history.
// Pure: every function takes the meta object and changes it in place; saving is the caller's job.
import { rivalOf, studyMoves } from './rival.js';
import { UPGRADES, MOVE_UNLOCK_COST, STARTER_UNLOCKS, SMITH_MOVES } from '../data/hearth.js';
import { FIGHTER_MOVES, FIGHTER_START_LOADOUT } from '../data/moves.fighter.js';
import { ASCENDANT_START_LOADOUT, CLASS_BASE, FORMS } from '../data/moves.ascendant.js';
import { CHARACTERS } from '../data/hearth.js';
import { CONTESTANT_START_LOADOUT } from '../data/moves.contestant.js';
import { DUELIST_LOADOUT } from '../data/moves.duelist.js';
import { ROGUE_START_LOADOUT, ROGUE_MOVES } from '../data/moves.rogue.js';
import { CARDS, STARTER_DECKS, CARD_UNLOCK_COST, isStarterCard } from '../data/cards.js';
import { TUNING } from '../data/tuning.js';

/**
 * @typedef {Object} Meta
 * @property {number} embers
 * @property {Record<string, number>} upgrades       tier bought per upgrade id
 * @property {string[]} unlockedMoves                pool moves that may appear in runs
 * @property {Record<string, {seen: number, killed: number}>} bestiary
 * @property {{runs: number, wins: number, deaths: number, fights: number, bestFloor: number, embersEarned: number}} stats
 * @property {{seed: string, won: boolean, floors: number, embers: number}[]} history
 * @property {string[]|null} startLoadout            the Fighter's chosen starting loadout, or null for the default
 * @property {string[]} [characters]                 unlocked characters (the Fighter always)
 * @property {string} [character]                    who the next run plays
 * @property {Record<string, number>} [achievements]    silly achievements earned, with counts
 * @property {string[]} [unlockedCards]             Duelist cards unlocked at the Shrine
 * @property {string} [deckChoice]                   the Duelist's starting deck ('aggressive' or 'defensive')
 * @property {string[]} [forms]                      unlocked Ascendant forms
 * @property {Record<string, string[]>} [kits]       chosen starting loadouts for other characters
 */

/** @returns {Meta} */
export function createMeta() {
  return {
    embers: 0, upgrades: {}, unlockedMoves: [...STARTER_UNLOCKS], bestiary: {},
    stats: { runs: 0, wins: 0, deaths: 0, fights: 0, bestFloor: 0, embersEarned: 0 }, history: [], startLoadout: null,
    characters: ['fighter'], character: 'fighter', forms: [], kits: {},
    puzzles: { stars: {}, chapters: {} },
    intro: { done: false, all: false },
  };
}

/**
 * TEMPORARY (testing aid, to be removed): unlock every character, form, move, card and upgrade, skip the tutorial and open
 * every part of the Hearth. Reachable from the title screen and Settings.
 * @param {Meta} m
 */
export function unlockEverything(m) {
  m.embers += 99999;
  for (const c of CHARACTERS) if (c.built) buyCharacter(m, c.id);
  for (const id of Object.keys(FORMS)) buyForm(m, id);
  for (const id of SMITH_MOVES) unlockMove(m, id);
  for (const id of Object.keys(CARDS)) buyCard(m, id);
  for (const u of UPGRADES) while (buyUpgrade(m, u.id)) { /* buy every tier */ }
  m.intro = { done: true, all: true };
  m.embers = Math.max(m.embers, 5000);
}

/** The Hearth opens gradually: buildings and extras appear after the first finished run (or when everything is unlocked). @param {Meta} m */
export const hearthOpen = (m) => m.stats.runs >= 1 || !!(m.intro && m.intro.all);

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

/** The character the next run plays. @param {Meta} m */
export const classOf = (m) => (m.characters || ['fighter']).includes(m.character || 'fighter') ? (m.character || 'fighter') : 'fighter';

/** A character's starting kit. @param {string} cls */
export const classKit = (cls) => (cls === 'rogue' ? ROGUE_START_LOADOUT : cls === 'duelist' ? DUELIST_LOADOUT : cls === 'ascendant' ? ASCENDANT_START_LOADOUT : cls === 'contestant' ? CONTESTANT_START_LOADOUT : FIGHTER_START_LOADOUT);

/** Moves the player may put in a starting loadout: the character's kit plus what is unlocked for them. @param {Meta} m @param {string} [cls] */
export function startPool(m, cls = classOf(m)) {
  if (cls === 'duelist') return [...DUELIST_LOADOUT];
  if (cls === 'rogue') return Object.keys(ROGUE_MOVES).filter((id) => ['shiv', 'loadedStab', 'coinFlick', 'gamblersDash', 'duskcloak', 'reroll', 'palmTrick', 'rooftopRoll', 'dustToss', 'slipKnife', 'cutpurseGrab'].includes(id));
  if (cls === 'ascendant') {
    const forms = (m.forms || []).map((f) => FORMS[f].moveId);
    return [...ASCENDANT_START_LOADOUT, ...forms, ...((m.forms || []).includes('tempest') ? ['thunderPalm'] : [])];
  }
  if (cls === 'contestant') return [...CONTESTANT_START_LOADOUT, 'lowBlow', 'bearHug', 'chairShove'];
  return [...FIGHTER_START_LOADOUT, ...m.unlockedMoves];
}

/** @param {Meta} m @param {string} cls */
const savedKit = (m, cls) => (cls === 'fighter' ? m.startLoadout : (m.kits || {})[cls] || null);

/** The starting loadout for a new run (validated against what is unlocked). @param {Meta} m */
export function startingLoadout(m) {
  const cls = classOf(m);
  const slots = TUNING.player.loadoutSlots + tierOf(m, 'slots');
  const pool = startPool(m, cls);
  const chosen = (savedKit(m, cls) || classKit(cls)).filter((id, i, a) => pool.includes(id) && a.indexOf(id) === i).slice(0, slots);
  return chosen.length ? chosen : [...classKit(cls)];
}

/** Save a chosen starting loadout. Returns false if it is empty, too long or uses a locked move. @param {Meta} m @param {string[]} ids */
export function setStartLoadout(m, ids) {
  const cls = classOf(m);
  const uniq = [...new Set(ids)];
  const slots = TUNING.player.loadoutSlots + tierOf(m, 'slots');
  if (!uniq.length || uniq.length > slots || !uniq.every((id) => startPool(m, cls).includes(id))) return false;
  if (cls === 'fighter') m.startLoadout = uniq; else (m.kits ||= {})[cls] = uniq;
  return true;
}

/** Forget the chosen loadout of the current character. @param {Meta} m */
export function resetKit(m) { if (classOf(m) === 'fighter') m.startLoadout = null; else (m.kits ||= {})[classOf(m)] = /** @type {any} */ (null); }

/** Cards the Duelist's runs may offer: the starter set plus what the Shrine unlocked. @param {Meta} m */
export const cardPool = (m) => Object.keys(CARDS).filter((id) => isStarterCard(id) || (m.unlockedCards || []).includes(id));

/** Cost of unlocking a locked card, or null if it is already in the pool. @param {Meta} m @param {string} id */
export const cardCost = (m, id) => (CARDS[id] && !cardPool(m).includes(id) ? CARD_UNLOCK_COST[CARDS[id].rarity] : null);

/** Unlock a card with Embers. @param {Meta} m @param {string} id */
export function buyCard(m, id) {
  const c = cardCost(m, id);
  if (c === null || m.embers < c) return false;
  m.embers -= c;
  m.unlockedCards = [...(m.unlockedCards || []), id];
  return true;
}

/** Choose the Duelist's starting deck. @param {Meta} m @param {string} id */
export function chooseDeck(m, id) {
  if (!(/** @type {any} */ (STARTER_DECKS))[id]) return false;
  m.deckChoice = id;
  return true;
}

/** Unlock a character with Embers at the Shrine. Returns false if it is unknown, owned or too dear. @param {Meta} m @param {string} id */
export function buyCharacter(m, id) {
  const c = CHARACTERS.find((x) => x.id === id);
  if (!c || !c.built || (m.characters || ['fighter']).includes(id) || m.embers < c.cost) return false;
  m.embers -= c.cost;
  m.characters = [...(m.characters || ['fighter']), id];
  return true;
}

/** Choose who the next run plays (must be unlocked). @param {Meta} m @param {string} id */
export function selectCharacter(m, id) {
  if (!(m.characters || ['fighter']).includes(id)) return false;
  m.character = id;
  return true;
}

/** Unlock an Ascendant form at the Shrine of Masks. @param {Meta} m @param {string} id */
export function buyForm(m, id) {
  const f = FORMS[id];
  if (!f || !(m.characters || []).includes('ascendant') || (m.forms || []).includes(id) || m.embers < f.cost) return false;
  m.embers -= f.cost;
  m.forms = [...(m.forms || []), id];
  return true;
}

/** The numbers every new run starts from, after Hearth upgrades. @param {Meta} m */
export function bonuses(m) {
  const cls = classOf(m);
  const base = /** @type {any} */ (CLASS_BASE)[cls] || TUNING.player;
  return {
    hp: base.maxHp + 3 * tierOf(m, 'yardHp'),
    stamina: TUNING.player.startStamina + tierOf(m, 'yardStamina'),
    guard: base.maxGuard + tierOf(m, 'yardGuard'),
    slots: TUNING.player.loadoutSlots + tierOf(m, 'slots'),
    restPct: 0.3 + 0.1 * tierOf(m, 'restHeal') + (cls === 'ascendant' ? 0.1 : 0),   // he eats everything at camp
    tailTraining: tierOf(m, 'tailTraining') > 0,
    sponsor: { quality: tierOf(m, 'sponsorQuality'), fourth: tierOf(m, 'sponsorFourth') > 0 },
    extraOption: tierOf(m, 'extraOption'),
    startCharm: tierOf(m, 'qmCharm') > 0,
    startGold: tierOf(m, 'qmGold') > 0 ? 25 : 0,
    locked: cls === 'fighter' ? SMITH_MOVES.filter((id) => !m.unlockedMoves.includes(id)) : [],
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
  const hm = Math.max(0, Math.min(10, /** @type {any} */ (run).heat || 0));
  gain = Math.round(gain * (1 + 0.1 * hm));   // Heat: +10% Embers per level (spec 18.5)
  m.embers += gain;
  if (run.over.won) { const c = /** @type {any} */ (run).classId || 'fighter'; m.bestHeat = m.bestHeat || {}; m.bestHeat[c] = Math.max(m.bestHeat[c] ?? -1, hm); }
  for (const a of /** @type {any} */ (run).achievements || []) { m.achievements = m.achievements || {}; m.achievements[a] = (m.achievements[a] || 0) + 1; }
  { const rr = /** @type {any} */ (run).rival; if (rr) { const mr = rivalOf(m); mr.level = Math.max(mr.level, rr.level); mr.wins = Math.max(mr.wins, rr.wins); mr.last = rr.last || mr.last; if (/** @type {any} */ (run).settledRival) mr.settled = true;
    const st = studyMoves(/** @type {any} */ (run).moveUse || {}, /** @type {any} */ (run).classId || 'fighter'); mr.studied = st.moves; mr.confused = st.confused; mr.killedBy = run.over.won ? mr.killedBy : (/** @type {any} */ (run).lastFoe || null); mr.lastClass = /** @type {any} */ (run).classId || null; mr.lastHeat = /** @type {any} */ (run).heat || 0; } }
  if (/** @type {any} */ (run).fusedList && /** @type {any} */ (m.upgrades).fusionCodex) { const fl = /** @type {any} */ (m).fusions ||= []; for (const id of /** @type {any} */ (run).fusedList) if (!fl.includes(id)) fl.push(id); }
  m.stats.runs += 1;
  m.stats.embersEarned += gain;
  m.stats.fights += run.stats.fights;
  m.stats.bestFloor = Math.max(m.stats.bestFloor, run.stats.floors);
  if (run.over.won) m.stats.wins += 1; else m.stats.deaths += 1;
  m.history.unshift({ seed: run.seed, won: run.over.won, floors: run.stats.floors, embers: gain });
  m.history = m.history.slice(0, 20);
  return gain;
}
