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
  { id: 'sponsorQuality', building: 'shrine', cls: 'contestant', name: 'Sponsor Deals: Quality', text: 'The Contestant: crate contents are better (longer-lasting weapons, stronger items).', costs: [30, 60] },
  { id: 'sponsorFourth', building: 'shrine', cls: 'contestant', name: 'Sponsor Deals: Fourth Crate', text: 'The Contestant: a fourth sponsor crate at 20 Hype.', costs: [50] },
  { id: 'tailTraining', building: 'shrine', cls: 'ascendant', name: 'Tail Training', text: 'The Ascendant: enemy grabs no longer deal extra stun.', costs: [30] },
  { id: 'yardHp', building: 'yard', name: 'Iron Constitution', text: '+3 max HP per tier.', costs: [10, 20, 35, 55, 80] },
  { id: 'yardStamina', building: 'yard', name: 'Second Wind', text: '+1 starting stamina per tier.', costs: [25, 60] },
  { id: 'yardGuard', building: 'yard', name: 'Stout Stance', text: '+1 max guard per tier.', costs: [15, 35, 60] },
  { id: 'slots', building: 'table', name: 'Deeper Satchel', text: '+1 loadout slot per tier (up to 10).', costs: [40, 90] },
  { id: 'restHeal', building: 'table', name: 'Better Bedrolls', text: 'Rest nodes heal +10% more.', costs: [30] },
  { id: 'extraOption', building: 'table', name: "Strategist's Eye", text: 'See one extra move option in rewards.', costs: [50] },
  { id: 'qmCharm', building: 'quartermaster', name: 'Starting Charm', text: 'Start each run with a charm, chosen from two commons.', costs: [45] },
  { id: 'qmGold', building: 'quartermaster', name: 'Travel Purse', text: 'Start each run with 25 gold.', costs: [20] },
];

/** @type {Record<string, {name: string, blurb: string}>} */
export const BUILDINGS = {
  yard: { name: 'Training Yard', blurb: 'Harder bodies. Permanent bonuses for every run.' },
  smith: { name: 'Weaponsmith', blurb: 'Unlock moves so they can turn up in runs.' },
  table: { name: 'War Table', blurb: 'More slots, better rests, wider choices.' },
  shrine: { name: 'Shrine of Masks', blurb: 'Fighters who may yet answer the call.' },
  quartermaster: { name: 'Quartermaster', blurb: 'Start each run a little ahead.' },
  chronicle: { name: 'Chronicle Hall', blurb: 'Enemies met, runs made, lifetime tallies.' },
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
