// @ts-check
// The Hearth (spec 8): buildings and what they sell. Costs are Embers and escalate per tier. Pure data.
import { FIGHTER_MOVES, FIGHTER_START_LOADOUT } from './moves.fighter.js';

/**
 * @typedef {Object} Upgrade
 * @property {string} id
 * @property {string} building
 * @property {string} name
 * @property {string} text
 * @property {number[]} costs   one cost per tier
 */

/** @type {Upgrade[]} */
export const UPGRADES = [
  { id: 'sponsorQuality', building: 'shrine', cls: 'contestant', name: 'Sponsor Deals: Quality', text: 'The Contestant: sponsor crates hold better things (weapons last longer, items are stronger).', costs: [30, 60] },
  { id: 'sponsorFourth', building: 'shrine', cls: 'contestant', name: 'Sponsor Deals: Fourth Crate', text: 'The Contestant: one more sponsor crate drops when his Hype bar reaches 20.', costs: [50] },
  { id: 'tailTraining', building: 'shrine', cls: 'ascendant', name: 'Tail Training', text: 'The Ascendant: enemy grabs no longer stun him for extra time.', costs: [30] },
  { id: 'yardHp', building: 'yard', name: 'Iron Constitution', text: '+3 max HP (your health) at the start of every run, per level.', costs: [10, 20, 35, 55, 80] },
  { id: 'yardStamina', building: 'yard', name: 'Second Wind', text: 'Start each fight with +1 stamina (stamina pays for most moves), per level.', costs: [25, 60] },
  { id: 'yardGuard', building: 'yard', name: 'Stout Stance', text: '+1 max guard per level (guard is how much blocking you can do before it breaks).', costs: [15, 35, 60] },
  { id: 'slots', building: 'table', name: 'Deeper Satchel', text: 'Carry +1 more move into each fight, per level (up to 10).', costs: [40, 90] },
  { id: 'restHeal', building: 'table', name: 'Better Bedrolls', text: 'Resting at a campfire on the map heals 10% more.', costs: [30] },
  { id: 'extraOption', building: 'table', name: "Strategist's Eye", text: 'Reward screens offer one more move to pick from.', costs: [50] },
  { id: 'fusionCodex', building: 'smith', name: 'Fusion Codex', text: 'Records every move fusion you discover in the Chronicle. Discovered fusions can then appear as rare rewards.', costs: [20] },
  { id: 'qmCharm', building: 'quartermaster', name: 'Starting Charm', text: 'Start each run with a charm (a passive bonus). You pick 1 of 2.', costs: [45] },
  { id: 'qmGold', building: 'quartermaster', name: 'Travel Purse', text: 'Start each run with 25 gold to spend at shops.', costs: [20] },
];

/** @type {Record<string, {name: string, blurb: string}>} */
export const BUILDINGS = {
  yard: { name: 'Training Yard', blurb: 'Spend Embers to start every run tougher: more health, stamina and guard. These last forever.' },
  smith: { name: 'Weaponsmith', blurb: 'Spend Embers to unlock new moves. Unlocked moves can then be offered to you as rewards during runs. Also choose which moves you start with.' },
  table: { name: 'War Table', blurb: 'Carry more moves, heal more when you rest, and see more choices after a fight.' },
  shrine: { name: 'Shrine of Masks', blurb: 'Unlock new characters. Each fights in a different way and has its own moves. Pick who you play as here.' },
  quartermaster: { name: 'Quartermaster', blurb: 'Start every run with a free charm or some gold.' },
  chronicle: { name: 'Chronicle Hall', blurb: 'A record of the enemies you have met and every run you have made.' },
};

/** Embers to unlock a pool move at the Weaponsmith, by rarity (spec 8.3). */
export const MOVE_UNLOCK_COST = { common: 8, uncommon: 15, rare: 25 };

/** Pool moves that are unlocked from the first run. The rest cost Embers (decision recorded in DECISIONS.md). */
export const STARTER_UNLOCKS = ['backStepPoke', 'battleCry', 'pommelBash'];

/** Moves the Weaponsmith can sell: every pool move that is not part of the starting kit. */
export const SMITH_MOVES = Object.keys(FIGHTER_MOVES).filter((id) => id !== 'longStun' && !FIGHTER_START_LOADOUT.includes(id));

/** Masked silhouettes at the Shrine. All but the Fighter say "Coming soon" until their milestone is built. */
export const CHARACTERS = [
  { id: 'fighter', name: 'The Fighter', hint: 'A wanderer with a stick and a grudge.', cost: 0, built: true },
  { id: 'ascendant', name: 'The Ascendant', hint: 'Cheerful, always hungry. Something glows in the palms.', cost: 120, built: true },
  { id: 'contestant', name: 'The Contestant', hint: 'Sarcastic, in a leather jacket, very much not here by choice.', cost: 160, built: true },
  { id: 'duelist', name: 'The Duelist', hint: 'Lanky, jeweled, and very sure the cards will answer.', cost: 200, built: true },
  { id: 'rogue', name: 'The Rogue', hint: 'Cloaked in dusk, coins in the fingers, dice always warm.', cost: 120, built: true },
];
