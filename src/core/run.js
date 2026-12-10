// @ts-check
// The run (spec 7): map generation, nodes, rewards, shop, events, rest. Pure and seeded: no DOM, no Math.random, no Date.
// A run is plain JSON. Screens call these functions and draw the result.
import { createRng, nextFloat, nextInt, pick } from './rng.js';
import { ENEMIES } from '../data/enemies.act1.js';
import { FIGHTER_MOVES, FIGHTER_START_LOADOUT } from '../data/moves.fighter.js';
import { ASCENDANT_MOVES, ASCENDANT_START_LOADOUT, FORM_ONLY } from '../data/moves.ascendant.js';
import { playerMove } from './moves.js';
import { CARDS, STARTER_DECKS, DECK_MIN } from '../data/cards.js';
import { DUELIST_LOADOUT } from '../data/moves.duelist.js';
import { ROGUE_MOVES, ROGUE_NO_REWARD } from '../data/moves.rogue.js';
import { CONTESTANT_MOVES, CONTESTANT_START_LOADOUT, CONTESTANT_NO_REWARD, CONTENTS, ACHIEVEMENTS } from '../data/moves.contestant.js';
import { CHARMS, applyCharmStats } from '../data/charms.js';
import { EVENTS } from '../data/events.js';
import { TUNING } from '../data/tuning.js';
import { bonuses, startingLoadout, createMeta, classOf, cardPool } from './meta.js';
import { heatMods, heatModsFor, runMods, runPrice, biggestMove } from './heat.js';
import { makeStage } from './stages.js';
import { whyNot, traitOf, fuseDef } from './fusion.js';
import { rivalOf, buildRival, registerRival, RIVAL_EMBERS, RIVAL_MAX_LEVEL, pickLine } from './rival.js';
import { STAGES, stagesOfAct, bossStageOfAct } from '../data/stages.js';

/** @typedef {'fight'|'elite'|'event'|'shop'|'rest'|'treasure'|'boss'|'forge'} NodeType */
/** @typedef {{id: string, floor: number, index: number, type: NodeType, next: string[], stage?: string, rival?: boolean}} MapNode */

export const ACT1 = { name: 'The Stone Maze', commons: ['goblin', 'pikeman', 'troll', 'crow'], elites: ['captain'], boss: 'warden', floors: 7 };
export const ACT2 = { name: 'The Drowned Fens', commons: ['harpy', 'hexAcolyte', 'bogMummy'], elites: ['wisp'], boss: 'witchQueen', floors: 7 };
export const ACT3 = { name: 'The Obsidian Peaks', commons: ['knight', 'gargoyle', 'imp'], elites: ['golem'], boss: 'wyrm', floors: 7 };
export const ACTS = [ACT1, ACT2, ACT3];
/** The act a run is in (runs saved before Act 2 existed have no `act`). @param {{act?: number}} run */
export const actOf = (run) => ACTS[(run.act || 1) - 1];
const WEIGHTS = /** @type {[NodeType, number][]} */ ([['fight', 45], ['elite', 12], ['event', 18], ['shop', 10], ['rest', 10], ['treasure', 5], ['forge', 4]]);

/** Move ids that rewards may offer: everything but the starting kit, and nothing locked (Hearth unlocks arrive in M6). */
export const lockedMoves = /** @type {Set<string>} */ (new Set());
export const REWARD_POOL = Object.keys(FIGHTER_MOVES).filter((id) => id !== 'longStun' && !FIGHTER_START_LOADOUT.includes(id));
/** Reward moves for a character. @param {string} [cls] */
export const rewardPoolFor = (cls) => (cls === 'rogue' ? Object.keys(ROGUE_MOVES).filter((id) => !ROGUE_NO_REWARD.includes(id)) : cls === 'contestant' ? Object.keys(CONTESTANT_MOVES).filter((id) => !CONTESTANT_START_LOADOUT.includes(id) && !CONTESTANT_NO_REWARD.includes(id)) : cls === 'ascendant' ? Object.keys(ASCENDANT_MOVES).filter((id) => !ASCENDANT_START_LOADOUT.includes(id) && !FORM_ONLY.includes(id)) : REWARD_POOL);

// ---- map ---------------------------------------------------------------------------------------------------------

/**
 * Non-crossing links between two floors: every node on the upper floor gets 1-2 links up, every node above gets one down.
 * @param {number} n @param {number} m @param {import('./rng.js').RngState} rng @returns {number[][]} for each of the n nodes, its linked indices
 */
function links(n, m, rng) {
  /** @type {number[][]} */
  const out = Array.from({ length: n }, () => []);
  if (n <= m) {
    const size = Array(n).fill(1);
    let extra = m - n;
    while (extra > 0) { const i = nextInt(rng, n); if (size[i] < 2) { size[i] += 1; extra -= 1; } }
    let j = 0;
    for (let i = 0; i < n; i++) for (let k = 0; k < size[i]; k++) out[i].push(j++);
  } else {
    // several nodes share one node above: contiguous groups
    const size = Array(m).fill(1);
    let extra = n - m;
    while (extra > 0) { size[nextInt(rng, m)] += 1; extra -= 1; }
    let i = 0;
    for (let j = 0; j < m; j++) for (let k = 0; k < size[j]; k++) out[i++].push(j);
  }
  // an optional extra link to the neighbour's first child (never crosses: it shares an endpoint)
  for (let i = 0; i < n - 1; i++) {
    const last = out[i][out[i].length - 1], first = out[i + 1][0];
    if (out[i].length === 1 && first === last + 1 && nextFloat(rng) < 0.4) out[i].push(first);
  }
  return out;
}

/** @param {number|string} seed @param {number} [act] 1-3 */
export function generateMap(seed, act = 1, heat = 0) {
  const rng = createRng(act === 1 ? `map:${seed}` : `map:${seed}:act${act}`);
  const total = ACT1.floors + 1;
  const counts = Array.from({ length: total }, (_, f) => (f === total - 1 ? 1 : 2 + nextInt(rng, 3)));
  /** @type {MapNode[][]} */
  const floors = counts.map((c, f) => Array.from({ length: c }, (_, i) => ({ id: `${f + 1}.${i}`, floor: f + 1, index: i, type: /** @type {NodeType} */ ('fight'), next: [] })));
  for (let f = 0; f < total - 1; f++) {
    const l = links(counts[f], counts[f + 1], rng);
    floors[f].forEach((node, i) => { node.next = l[i].map((j) => floors[f + 1][j].id); });
  }
  const parents = (/** @type {MapNode} */ n) => (n.floor === 1 ? [] : floors[n.floor - 2].filter((p) => p.next.includes(n.id)));
  for (const row of floors) for (const node of row) {
    if (node.floor === total) { node.type = 'boss'; continue; }
    if (node.floor === 1) { node.type = 'fight'; continue; }
    if (node.floor === ACT1.floors) { node.type = 'rest'; continue; }
    const noElite = node.floor <= 2 || parents(node).some((p) => p.type === 'elite');
    const eliteW = heatMods(heat).eliteWeight;
    const opts = WEIGHTS.filter(([t]) => !(noElite && t === 'elite')).map(([t, w]) => /** @type {[NodeType, number]} */ ([t, t === 'elite' ? eliteW : w]));
    let r = nextFloat(rng) * opts.reduce((a, [, w]) => a + w, 0);
    node.type = opts[opts.length - 1][0];
    for (const [t, w] of opts) { r -= w; if (r < 0) { node.type = t; break; } }
  }
  const all = floors.flat();
  for (const n of all) if (n.type === 'fight' || n.type === 'elite' || n.type === 'boss') n.stage = n.type === 'boss' ? bossStageOfAct(act) : pick(rng, stagesOfAct(act));
  if (!all.some((n) => n.type === 'shop')) {
    const cand = all.filter((n) => n.floor >= 3 && n.floor < ACT1.floors && (n.type === 'fight' || n.type === 'event'));
    pick(rng, cand).type = 'shop';
  }
  // one Rival node per act replaces an Elite (or, failing that, a fight), on an optional branch (spec 18.4)
  const rv = all.find((n) => n.type === 'elite' && n.floor >= 3) || all.find((n) => n.type === 'fight' && n.floor >= 3 && n.floor < ACT1.floors - 1);
  if (rv) { rv.type = 'elite'; rv.rival = true; }
  return { floors };
}

// ---- run state ---------------------------------------------------------------------------------------------------

/**
 * @typedef {Object} Run
 * @property {string} seed
 * @property {import('./rng.js').RngState} rng
 * @property {{floors: MapNode[][]}} map
 * @property {string|null} nodeId       the node the player stands on (null before floor 1)
 * @property {{type: NodeType, id: string, data: any, stage: string}|null} current   what is happening at that node
 * @property {number} hp
 * @property {number} gold
 * @property {string[]} collection
 * @property {string[]} loadout
 * @property {Record<string, number>} upgrades
 * @property {string[]} charms
 * @property {string[]} bag             commons not yet seen
 * @property {{fights: number, floors: number, embers: number, goldEarned: number}} stats
 * @property {null|{won: boolean, embers: number}} over
 * @property {{hp: number, stamina: number, guard: number, slots: number, restPct: number, extraOption: number}} base   starting numbers after Hearth upgrades
 * @property {string[]} locked        pool moves this save has not unlocked
 * @property {string[]} killed        enemy ids beaten this run
 * @property {string[]} seen          enemy ids met this run
 * @property {boolean} [banked]
 * @property {number} act            1-3
 * @property {string} [classId]      the character playing this run
 * @property {boolean} [tailTraining] Ascendant grab weakness removed
 * @property {{quality: number, fourth: boolean}} [sponsor] Sponsor Deals
 * @property {string[]} [deck]         the Duelist's deck (card ids, copies allowed)
 * @property {string[]} [cardPool]     cards this run may offer
 * @property {string[]} [achievements] achievements earned this run (each once)
 * @property {string[]} [newAchievements] earned by the last fight (for the banner)
 * @property {string[]} [sponsorBag]   Sponsor Offers bought, used at the start of the next fight
 * @property {number} [actCleared]   set for one map screen after a boss falls and the next act begins
 * @property {any} [battle]           the battle in progress, saved at each decision point
 */

/** @param {number|string} seed @param {import('./meta.js').Meta} [meta] the save's Hearth progress (defaults to a fresh one) @returns {Run} */
export function createRun(seed, meta = createMeta(), opts = /** @type {{heat?: number, heatLevels?: number[], daily?: any}} */ ({})) {
  const b = bonuses(meta);
  const heat = Math.max(0, Math.min(10, opts.heat || 0));
  const hm = opts.heatLevels ? heatModsFor(opts.heatLevels) : heatMods(heat);
  const start = startingLoadout(meta);
  { const rm = rivalOf(meta); if (rm.settled && classOf(meta) !== 'duelist' && !start.includes('valesGambit')) start.push('valesGambit'); if (!rm.studied.length) rm.studied = ['jab', 'poke', 'shinRake']; }
  /** @type {Run} */
  const run = {
    seed: String(seed), rng: createRng(`run:${seed}`), map: generateMap(seed, 1, hm.eliteWeight > 12 ? 3 : 0), nodeId: null, rival: { ...rivalOf(meta) }, current: null, heat, heatLevels: opts.heatLevels, daily: opts.daily || null, log: [],
    hp: Math.max(1, Math.round(b.hp * hm.startHpPct)), gold: b.startGold, collection: [...start], loadout: [...start], upgrades: {}, charms: [],
    bag: [], stats: { fights: 0, floors: 0, embers: 0, goldEarned: 0 }, over: null,
    base: { hp: b.hp, stamina: b.stamina, guard: b.guard, slots: b.slots, restPct: Math.max(0.1, b.restPct - hm.restPenalty), extraOption: b.extraOption },
    locked: b.locked, killed: [], seen: [], act: 1, classId: classOf(meta), cardPool: classOf(meta) === 'duelist' ? cardPool(meta) : [], deck: classOf(meta) === 'duelist' ? [...(/** @type {any} */ (STARTER_DECKS))[meta.deckChoice || 'aggressive'].cards] : undefined, tailTraining: b.tailTraining, sponsor: b.sponsor, achievements: [], sponsorBag: [],
  };
  if (run.classId === 'duelist') { run.collection = /** @type {string[]} */ (run.deck); run.loadout = [...DUELIST_LOADOUT]; }
  if (b.startCharm) {
    const commons = Object.keys(CHARMS).filter((id) => CHARMS[id].rarity === 'common');
    const picks = [];
    while (picks.length < 2) picks.push(...commons.splice(nextInt(run.rng, commons.length), 1));
    run.current = { type: 'treasure', id: 'start', stage: 'reward', data: { charms: picks, isStart: true } };
  }
  return run;
}

/** End the run early: it counts as a defeat and still banks the Embers earned so far. @param {Run} run */
export function abandon(run) {
  if (run.over) return;
  run.over = { won: false, embers: run.stats.embers + run.stats.floors };
  run.stats.embers = run.over.embers;
  run.current = null;
}

/** @param {Run} run */
export const maxHp = (run) => applyCharmStats({ maxHp: run.base.hp, maxGuard: 0, maxStamina: 0, stamina: 0 }, run.charms).maxHp;
/** @param {Run} run @param {number} n */
const heal = (run, n) => { run.hp = Math.min(maxHp(run), run.hp + n); };
/** @param {Run} run @param {string} id */
export const nodeById = (run, id) => run.map.floors.flat().find((n) => n.id === id);

/** Nodes the player may step to now. @param {Run} run */
export function availableNodes(run) {
  if (run.over || run.current) return [];
  if (run.nodeId === null) return run.map.floors[0];
  const here = /** @type {MapNode} */ (nodeById(run, run.nodeId));
  return here.next.map((id) => /** @type {MapNode} */ (nodeById(run, id)));
}

// ---- rewards -----------------------------------------------------------------------------------------------------

/** @param {Run} run @param {string} id */
const rarityOf = (id) => /** @type {any} */ (playerMove(id)).rarity;
const MOVE_PRICE = { common: 40, uncommon: 70, rare: 110 };

/**
 * Up to `n` distinct moves the player does not own, none locked, weighted by rarity.
 * @param {Run} run @param {number} n @param {{common: number, uncommon: number, rare: number}} w
 */
export function rollMoves(run, n, w) {
  const left = run.classId === 'duelist' ? (run.cardPool || []).slice() : rewardPoolFor(run.classId).filter((id) => !run.collection.includes(id) && !lockedMoves.has(id) && !run.locked.includes(id));
  /** @type {string[]} */
  const out = [];
  while (out.length < n && left.length) {
    const weights = left.map((id) => w[/** @type {'common'|'uncommon'|'rare'} */ (rarityOf(id))] || 1);
    let r = nextFloat(run.rng) * weights.reduce((a, b) => a + b, 0);
    let k = left.length - 1;
    for (let i = 0; i < left.length; i++) { r -= weights[i]; if (r < 0) { k = i; break; } }
    out.push(left[k]);
    left.splice(k, 1);
  }
  return out;
}

/** Up to `n` distinct charms the player does not own. @param {Run} run @param {number} n */
export function rollCharms(run, n) {
  const left = Object.keys(CHARMS).filter((id) => !run.charms.includes(id) && (!CHARMS[id].cls || CHARMS[id].cls === run.classId));
  /** @type {string[]} */
  const out = [];
  while (out.length < n && left.length) out.push(left.splice(nextInt(run.rng, left.length), 1)[0]);
  return out;
}

/** Moves the player owns that can still be upgraded. @param {Run} run */
export const upgradable = (run) => run.collection.filter((id) => playerMove(id) && (run.upgrades[id] || 0) < (playerMove(id)?.upgrades || []).length);

/** @param {Run} run @param {number} lo @param {number} hi */
function rollGold(run, lo, hi) {
  const base = lo + nextInt(run.rng, hi - lo + 1);
  const g = Math.round(base * (run.charms.includes('gildedPurse') ? 1.25 : 1));
  run.gold += g; run.stats.goldEarned += g;
  return g;
}

/** @param {Run} run @param {string} id */
export function gainMove(run, id) {
  if (run.classId === 'duelist') { (run.deck ||= []).push(id); run.collection = run.deck; return; }
  if (!run.collection.includes(id)) run.collection.push(id);
  if (run.loadout.length < run.base.slots && !run.loadout.includes(id)) run.loadout.push(id);
}

/** @param {Run} run @param {string} id */
export function gainCharm(run, id) {
  if (run.charms.includes(id)) return;
  const before = maxHp(run);
  run.charms.push(id);
  run.hp += maxHp(run) - before;
}

/** @param {Run} run @param {string} id */
export function upgradeMove(run, id) {
  if (!upgradable(run).includes(id)) return false;
  run.upgrades[id] = (run.upgrades[id] || 0) + 1;
  return true;
}

// ---- nodes -------------------------------------------------------------------------------------------------------

/** Next common from the shuffled bag (no repeats until all have appeared). @param {Run} run */
function nextCommon(run) {
  if (!run.bag.length) run.bag = [...actOf(run).commons];
  return run.bag.splice(nextInt(run.rng, run.bag.length), 1)[0];
}

/** Step onto a node and set up what happens there. @param {Run} run @param {string} id */
export function enterNode(run, id) {
  if (!availableNodes(run).some((n) => n.id === id)) throw new Error(`cannot enter ${id}`);
  const node = /** @type {MapNode} */ (nodeById(run, id));
  run.nodeId = id;
  run.stats.floors = node.floor + ((run.act || 1) - 1) * (ACT1.floors + 1);
  run.actCleared = 0;
  /** @type {any} */
  let data = {};
  let stage = 'node';
  switch (node.type) {
    case 'fight': data = { enemy: (run.act === 3 && runMods(run).act3Elites) ? pick(run.rng, actOf(run).elites) : nextCommon(run) }; stage = 'battle'; if (data.enemy && actOf(run).elites.includes(data.enemy)) data.asElite = true; break;
    case 'elite':
      if (node.rival) { const rv = /** @type {any} */ (run).rival; data = { enemy: 'rival', rival: true, rivalDef: buildRival(rv.level, rv.studied), line: pickLine({ when: 'before', cls: run.classId, level: rv.level, wins: rv.wins, last: rv.last, killedBy: rv.killedBy, heat: run.heat || 0, usedFeared: false, act: run.act || 1 }, run.rng) }; registerRival(data.rivalDef); }
      else data = { enemy: pick(run.rng, actOf(run).elites) };
      stage = 'battle'; break;
    case 'boss': data = { enemy: actOf(run).boss }; stage = 'battle'; break;
    case 'treasure': data = { charms: rollCharms(run, 2) }; stage = 'reward'; break;
    case 'event': data = { event: pick(run.rng, EVENTS).id, result: null }; break;
    case 'shop': data = shopStock(run); break;
    case 'rest': data = { used: false }; break;
    case 'forge': data = { used: false, cards: run.classId === 'duelist' }; break;
    default: break;
  }
  run.current = { type: node.type, id, data, stage };
  if (stage === 'battle' && !run.seen.includes(data.enemy)) run.seen.push(data.enemy);
  return run.current;
}

/** @param {Run} run */
function shopStock(run) {
  const hp = (/** @type {number} */ n) => runPrice(run, n);
  const moves = rollMoves(run, 3, { common: 50, uncommon: 35, rare: 15 }).map((id) => ({ id, price: hp(MOVE_PRICE[/** @type {'common'} */ (rarityOf(id))]), sold: false }));
  const charms = rollCharms(run, 2).map((id) => ({ id, price: hp(CHARMS[id].price), sold: false }));
  /** @type {any[]} */
  const offers = [];
  if (run.classId === 'contestant') {
    const pool = CONTENTS.slice();
    for (let i = 0; i < 2; i++) { const c = pool.splice(nextInt(run.rng, pool.length), 1)[0]; offers.push({ id: c.id, price: hp(c.kind === 'weapon' ? 20 : 15), sold: false }); }
  }
  return { moves, charms, offers, upgradeSold: false, healSold: false, forgetSold: false };
}

/** The stage of the current node (spec 18.6); older saves without one use the plain act stage. @param {Run} run */
function nodeStage(run) {
  const n = run.nodeId ? nodeById(run, run.nodeId) : null;
  const id = n && /** @type {any} */ (n).stage;
  return id && STAGES[id] ? makeStage(id) : { ...TUNING.defaultStage, id: `act${run.act || 1}` };
}

/** The enemy side of a battle, with Heat applied (more HP, +1 strike damage, armor on an elite's biggest move). @param {Run} run @param {NonNullable<Run['current']>} cur */
function enemySetup(run, cur) {
  const hm = runMods(run);
  if (cur.data.rivalDef) registerRival(cur.data.rivalDef);
  const def = ENEMIES[cur.data.enemy];
  /** @type {any} */
  const e = { defId: cur.data.enemy };
  if (cur.data.rivalDef) e.rivalDef = cur.data.rivalDef;
  if (!hm.level || !def) return e;
  e.hp = Math.round(def.hp * hm.enemyHpMult);
  const elite = cur.type === 'elite' || cur.data.asElite;
  e.heat = { strike: hm.strikeBonus, thirdPhase: hm.thirdPhase, armorMove: hm.eliteArmor && elite ? biggestMove(def) : null };
  return e;
}

/** The battle setup for the current node. @param {Run} run */
export function battleSetup(run) {
  const cur = /** @type {NonNullable<Run['current']>} */ (run.current);
  const slots = Object.fromEntries(run.loadout.filter((id) => run.upgrades[id]).map((id) => [id, run.upgrades[id]]));
  return {
    seed: `${run.seed}:${run.nodeId}:${run.stats.fights}`,
    player: { defId: run.classId || 'fighter', tailTraining: !!run.tailTraining, sponsor: run.sponsor, startItems: [...(run.sponsorBag || [])], deck: run.classId === 'duelist' ? [...(run.deck || [])] : undefined, hp: run.base.hp, stamina: run.base.stamina, maxStamina: Math.max(2, TUNING.player.maxStamina - runMods(run).staminaPenalty), maxGuard: run.base.guard, loadout: [...run.loadout], upgrades: slots, charms: [...run.charms], curHp: run.hp },
    enemy: enemySetup(run, cur),
    stage: nodeStage(run),
  };
}

/**
 * Record a finished battle: carry HP over, then either end the run or produce the reward.
 * @param {Run} run @param {{won: boolean, hpLeft: number, achieved?: string[], damageTaken?: number, turns?: number, usedFeared?: boolean}} result
 */
export function finishBattle(run, result) {
  run.stats.damageTaken = (run.stats.damageTaken || 0) + (result.damageTaken || 0);
  run.stats.turns = (run.stats.turns || 0) + (result.turns || 0);
  { const t = /** @type {any} */ (run.current).type;
    (run.log ||= []).push({ act: run.act || 1, type: t, won: !!result.won, perfect: !!result.won && !(result.damageTaken > 0), floor: run.stats.floors }); }
  const cur = /** @type {NonNullable<Run['current']>} */ (run.current);
  run.hp = Math.max(0, result.hpLeft);
  run.sponsorBag = [];
  /** @type {string[]} */
  const fresh = [];
  for (const id of result.achieved || []) {
    if (!run.achievements) run.achievements = [];
    if (run.achievements.includes(id) || !(/** @type {any} */ (ACHIEVEMENTS))[id]) continue;
    run.achievements.push(id); fresh.push(id);
    run.gold += /** @type {any} */ (ACHIEVEMENTS)[id].gold; run.stats.goldEarned += /** @type {any} */ (ACHIEVEMENTS)[id].gold;
  }
  run.newAchievements = fresh;
  if (!result.won) {
    if (cur.data && cur.data.rival) { const rv = /** @type {any} */ (run).rival; rv.last = 'lost'; cur.data.after = pickLine({ when: 'after', outcome: 'lost', cls: run.classId, level: rv.level, wins: rv.wins, last: rv.last, killedBy: rv.killedBy, heat: run.heat || 0, usedFeared: !!result.usedFeared, act: run.act || 1 }, run.rng); }
    run.lastFoe = cur.data ? cur.data.enemy : null;
    run.over = { won: false, embers: run.stats.embers + run.stats.floors };
    run.stats.embers = run.over.embers;
    cur.stage = 'over';
    return;
  }
  run.stats.fights += 1;
  if (!run.killed.includes(cur.data.enemy)) run.killed.push(cur.data.enemy);
  const type = cur.type;
  const embers = type === 'boss' ? 15 : type === 'elite' ? 5 : 2;
  const goldK = 1 + 0.35 * ((run.act || 1) - 1);
  run.stats.embers += embers;
  if (cur.data.rival) {
    const rv = /** @type {any} */ (run).rival;
    run.stats.embers += RIVAL_EMBERS;
    run.rivalWins = (run.rivalWins || 0) + 1;
    cur.data.after = pickLine({ when: 'after', outcome: 'won', cls: run.classId, level: rv.level, wins: rv.wins, last: rv.last, killedBy: rv.killedBy, heat: run.heat || 0, usedFeared: !!result.usedFeared, act: run.act || 1 }, run.rng);
    if (rv.level >= RIVAL_MAX_LEVEL && (run.act || 1) === 3) { run.settledRival = true; cur.data.settled = true; }
    rv.wins += 1; rv.last = 'won';
    rv.level = Math.min(RIVAL_MAX_LEVEL, rv.level + 1);
  }
  if (cur.data.fromEvent) { if (cur.data.winGold) rollGold(run, cur.data.winGold, cur.data.winGold); cur.stage = 'done'; return; }
  const n = runMods(run).rewardChoices + run.base.extraOption;
  if (type === 'fight') cur.data = { ...cur.data, gold: rollGold(run, Math.round(8 * goldK), Math.round(14 * goldK)), moves: rollMoves(run, n, { common: 60, uncommon: 32, rare: 8 }) };
  else if (type === 'elite') cur.data = { ...cur.data, gold: rollGold(run, Math.round(20 * goldK), Math.round(30 * goldK)), charms: rollCharms(run, 2), moves: rollMoves(run, n, { common: 10, uncommon: 60, rare: 30 }) };
  else {
    heal(run, Math.ceil(maxHp(run) / 2));
    const rare = rollMoves(run, n, { common: 0, uncommon: 0.001, rare: 1 });
    cur.data = { ...cur.data, charms: rollCharms(run, 2), moves: rare, gold: 0 };
  }
  cur.stage = 'reward';
}

/**
 * Claim a reward. kind: 'move' (id), 'upgrade' (id), 'gold' (+10 instead), 'charm' (id).
 * @param {Run} run @param {'move'|'upgrade'|'gold'|'charm'} kind @param {string} [id]
 */
export function claim(run, kind, id) {
  const cur = /** @type {NonNullable<Run['current']>} */ (run.current);
  if (kind === 'move' && id) {
    if (cur.data.movePicked || !cur.data.moves || !cur.data.moves.includes(id)) return false;
    gainMove(run, id); cur.data.movePicked = true;
  } else if (kind === 'upgrade' && id) {
    if (cur.type !== 'fight' || cur.data.movePicked || !upgradeMove(run, id)) return false;
    cur.data.movePicked = true;
  } else if (kind === 'gold') {
    if (cur.type !== 'fight' || cur.data.movePicked) return false;
    run.gold += 10; run.stats.goldEarned += 10; cur.data.movePicked = true;
  } else if (kind === 'charm' && id) {
    if (!cur.data.charms || !cur.data.charms.includes(id) || cur.data.charmPicked) return false;
    gainCharm(run, id); cur.data.charmPicked = true;
  } else return false;
  return true;
}

/** Leave the current node: the next map step, or the end of the run after the boss. @param {Run} run */
export function leaveNode(run) {
  const cur = run.current;
  if (!cur) return;
  if (cur.type === 'boss' && !run.over) {
    if ((run.act || 1) < ACTS.length) {
      run.actCleared = run.act || 1;
      run.act = (run.act || 1) + 1;
      run.map = generateMap(run.seed, run.act, runMods(run).eliteWeight > 12 ? 3 : 0);
      run.nodeId = null;
      run.bag = [];
    } else run.over = { won: true, embers: run.stats.embers };
  }
  run.current = null;
}

// ---- shop, rest, events ------------------------------------------------------------------------------------------

/** @param {Run} run @param {'move'|'charm'} kind @param {string} id */
export function buy(run, kind, id) {
  const cur = /** @type {NonNullable<Run['current']>} */ (run.current);
  const list = kind === 'move' ? cur.data.moves : kind === 'offer' ? cur.data.offers : cur.data.charms;
  const item = (list || []).find((/** @type {any} */ x) => x.id === id);
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price; item.sold = true;
  if (kind === 'move') gainMove(run, id); else if (kind === 'offer') (run.sponsorBag ||= []).push(id); else gainCharm(run, id);
  return true;
}

/** Booster Pack (60 gold): open 5 cards and keep 2. @param {Run} run */
export function buyPack(run) {
  const cur = /** @type {NonNullable<Run['current']>} */ (run.current);
  if (run.classId !== 'duelist' || cur.data.packSold || run.gold < runPrice(run, 60)) return false;
  run.gold -= runPrice(run, 60); cur.data.packSold = true;
  cur.data.pack = { cards: rollMoves(run, 5, { common: 50, uncommon: 35, rare: 15 }), kept: 0 };
  return true;
}

/** Keep one card from an open pack (two may be kept). @param {Run} run @param {string} id */
export function packPick(run, id) {
  const cur = /** @type {NonNullable<Run['current']>} */ (run.current);
  const p = cur.data.pack;
  if (!p || p.kept >= 2) return false;
  const i = p.cards.indexOf(id);
  if (i < 0) return false;
  p.cards.splice(i, 1); p.kept += 1;
  gainMove(run, id);
  if (p.kept >= 2) cur.data.pack = null;
  return true;
}

/** @param {Run} run @param {'upgrade'|'heal'|'forget'|'fuse'} service @param {string} [id] */
export function buyService(run, service, id) {
  const cur = /** @type {NonNullable<Run['current']>} */ (run.current);
  const d = cur.data;
  const P = (/** @type {number} */ n) => runPrice(run, n);
  if (service === 'upgrade') { if (d.upgradeSold || run.gold < P(60) || !id || !upgradeMove(run, id)) return false; run.gold -= P(60); d.upgradeSold = true; return true; }
  if (service === 'fuse') { const [b, dn] = (id || '').split('|'); if (d.fuseSold || run.gold < P(80) || !fuse(run, b, dn)) return false; run.gold -= P(80); d.fuseSold = true; return true; }
  if (service === 'heal') { if (d.healSold || run.gold < P(30)) return false; run.gold -= P(30); d.healSold = true; heal(run, 8); return true; }
  if (d.forgetSold || run.gold < P(50) || !id || !forgetMove(run, id)) return false;
  run.gold -= P(50); d.forgetSold = true;
  return true;
}

/** Moves that can be the base of a fusion (strikes with a hit). @param {Run} run */
export const fuseBases = (run) => run.classId === 'duelist' ? [] : run.collection.filter((id) => { const m = playerMove(id); return !!m && m.kind === 'strike' && !!m.hit && !id.startsWith('fz:'); });
/** Moves that can donate (they have a trait to give). @param {Run} run @param {string} baseId */
export const fuseDonors = (run, baseId) => run.collection.filter((id) => id !== baseId && !id.startsWith('fz:') && traitOf(id) && !whyNot(playerMove(baseId), id));

/**
 * Fuse two owned moves: both are consumed, the fused move is added (and carried if either was). Returns the new id or null.
 * @param {Run} run @param {string} baseId @param {string} donorId
 */
export function fuse(run, baseId, donorId) {
  if (baseId === donorId || !run.collection.includes(baseId) || !run.collection.includes(donorId)) return null;
  const b = playerMove(baseId), d = playerMove(donorId);
  if (!b || !d || whyNot(b, donorId)) return null;
  const id = fuseDef(b, d).id;
  const carried = run.loadout.includes(baseId) || run.loadout.includes(donorId);
  run.upgrades[id] = Math.max(run.upgrades[baseId] || 0, run.upgrades[donorId] || 0);
  run.collection = run.collection.filter((x) => x !== baseId && x !== donorId); run.collection.push(id);
  run.loadout = run.loadout.filter((x) => x !== baseId && x !== donorId); if (carried) run.loadout.push(id);
  delete run.upgrades[baseId]; delete run.upgrades[donorId];
  (/** @type {any} */ (run).fusedList ||= []).push(id);
  return id;
}

/** The forge altar: one free fusion. @param {Run} run @param {string} b @param {string} d */
export function forgeFuse(run, b, d) {
  const cur = /** @type {any} */ (run.current);
  if (!cur || cur.type !== 'forge' || cur.data.used) return null;
  const id = fuse(run, b, d);
  if (id) cur.data.used = true;
  return id;
}

/** Remove a move from the collection (never the last four). @param {Run} run @param {string} id */
export function forgetMove(run, id) {
  if (run.classId === 'duelist') {
    const i = (run.deck || []).indexOf(id);
    if (i < 0 || run.deck.length <= DECK_MIN) return false;
    run.deck.splice(i, 1); run.collection = run.deck;
    return true;
  }
  if (!run.collection.includes(id) || run.collection.length <= 4) return false;
  run.collection = run.collection.filter((m) => m !== id);
  run.loadout = run.loadout.filter((m) => m !== id);
  if (run.loadout.length === 0) run.loadout.push(run.collection[0]);
  return true;
}

/** Edit the loadout (free at a rest, at any time between fights). @param {Run} run @param {string[]} ids */
export function setLoadout(run, ids) {
  const uniq = [...new Set(ids)];
  if (uniq.length < 1 || uniq.length > run.base.slots || !uniq.every((id) => run.collection.includes(id))) return false;
  run.loadout = uniq;
  return true;
}

/** Rest: 'heal' (30% max HP), 'upgrade' (id) or 'retrain' (id: the move to drop). @param {Run} run @param {'heal'|'upgrade'|'retrain'} choice @param {string} [id] */
export function rest(run, choice, id) {
  const cur = /** @type {NonNullable<Run['current']>} */ (run.current);
  if (cur.data.used) return false;
  if (choice === 'heal') heal(run, Math.ceil(maxHp(run) * run.base.restPct));
  else if (choice === 'upgrade') { if (!id || !upgradeMove(run, id)) return false; }
  else if (!id || !forgetMove(run, id)) return false;
  cur.data.used = true;
  return true;
}

/** Can the player take this event choice? @param {Run} run @param {import('../data/events.js').EventChoice} c */
export const canChoose = (run, c) => !c.requires || ((c.requires.gold || 0) <= run.gold && (c.requires.hp || 0) <= run.hp);

/** Take an event choice. Returns `{fight}` when it starts a fight. @param {Run} run @param {number} index */
export function chooseEvent(run, index) {
  const cur = /** @type {NonNullable<Run['current']>} */ (run.current);
  const ev = /** @type {import('../data/events.js').GameEvent} */ (EVENTS.find((e) => e.id === cur.data.event));
  const c = ev.choices[index];
  if (!c || cur.data.result !== null || !canChoose(run, c)) return null;
  const o = c.outcome;
  if (o.gold) { run.gold = Math.max(0, run.gold + o.gold); if (o.gold > 0) run.stats.goldEarned += o.gold; }
  if (o.hp) { if (o.hp > 0) heal(run, o.hp); else run.hp = Math.max(1, run.hp + o.hp); }
  if (o.gainMove) {
    const id = o.gainMove.startsWith('random_')
      ? rollMoves(run, 1, o.gainMove === 'random_common' ? { common: 1, uncommon: 0, rare: 0 } : { common: 0, uncommon: 1, rare: 0 })[0]
      : o.gainMove;
    if (id) gainMove(run, id);
  }
  for (let i = 0; i < (o.upgradeRandom || 0); i++) { const up = upgradable(run); if (up.length) upgradeMove(run, pick(run.rng, up)); }
  if (o.charm) { const id = rollCharms(run, 1)[0]; if (id) gainCharm(run, id); }
  cur.data.result = c.result;
  if (o.fight) { cur.type = 'fight'; cur.stage = 'battle'; cur.data = { enemy: o.fight, fromEvent: true, winGold: o.winGold || 0 }; return { fight: o.fight }; }
  return {};
}

/** Embers and the end-of-run summary text lines. @param {Run} run */
export function summary(run) {
  return [`Floors: ${run.stats.floors}/${(ACT1.floors + 1) * ACTS.length}`, `Fights won: ${run.stats.fights}`, `Gold earned: ${run.stats.goldEarned}`, `Charms: ${run.charms.length}`, `Moves: ${run.collection.length}`, `Embers: ${run.stats.embers}`];
}

void ENEMIES;
