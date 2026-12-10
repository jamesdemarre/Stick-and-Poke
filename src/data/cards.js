// @ts-check
// The Duelist's card game (spec 9.4): our own rules and our own cards. Costs are Ankhs (0-6). Card names are original.
// type: 'guardian' | 'spell' | 'snare'. Guardians have a fixed role: striker (attacks on a schedule), bulwark (takes hits meant
// for the Duelist), totem (a passive pulse). `offer` is how many of your own guardians a big one needs sacrificed.

/** @typedef {{id: string, name: string, type: 'guardian'|'spell'|'snare', cost: number, text: string, rarity: 'common'|'uncommon'|'rare', locked?: boolean, exile?: boolean,
 *   role?: 'striker'|'bulwark'|'totem', power?: number, toughness?: number, offer?: number, reach?: number, every?: number, pulse?: {ankh?: number, heal?: number, draw?: number},
 *   effect?: {kind: string, [k: string]: any}, projectile?: {speed: number, damage: number}, hit?: {range: [number, number], damage: number}}} Card */

/** @param {Card} c @returns {Card} */
const card = (c) => c;

/** @type {Record<string, Card>} */
export const CARDS = {
  duneJackal: card({ id: 'duneJackal', name: 'Dune Jackal', type: 'guardian', cost: 1, text: 'Striker, Power 2 / Toughness 3. Strikes every 4 ticks.', rarity: 'common', role: 'striker', power: 2, toughness: 3, reach: 1, every: 4 }),
  scorpionScout: card({ id: 'scorpionScout', name: 'Scorpion Scout', type: 'guardian', cost: 2, text: 'Striker, 3 / 2. Strikes every 3 ticks.', rarity: 'common', role: 'striker', power: 3, toughness: 2, reach: 1, every: 3 }),
  desertHound: card({ id: 'desertHound', name: 'Desert Hound', type: 'guardian', cost: 2, text: 'Striker, 2 / 4. Strikes every 3 ticks.', rarity: 'common', role: 'striker', power: 2, toughness: 4, reach: 1, every: 3 }),
  sandSerpent: card({ id: 'sandSerpent', name: 'Sand Serpent', type: 'guardian', cost: 3, text: 'Striker, 4 / 3. Reaches 3 cells. Strikes every 5 ticks.', rarity: 'uncommon', role: 'striker', power: 4, toughness: 3, reach: 3, every: 5 }),
  jackalPack: card({ id: 'jackalPack', name: 'Jackal Pack', type: 'guardian', cost: 3, text: 'Striker, 3 / 4. Reaches 2 cells. Strikes every 4 ticks.', rarity: 'uncommon', role: 'striker', power: 3, toughness: 4, reach: 2, every: 4 }),
  pharaohsGuard: card({ id: 'pharaohsGuard', name: "Pharaoh's Guard", type: 'guardian', cost: 4, text: 'Offering 1. Striker, 5 / 8.', rarity: 'rare', locked: true, role: 'striker', power: 5, toughness: 8, reach: 1, every: 4, offer: 1 }),
  greatSunBeetle: card({ id: 'greatSunBeetle', name: 'The Great Sun Beetle', type: 'guardian', cost: 6, text: 'Offering 2. Striker, 6 / 12. Its strike hits 2 cells.', rarity: 'rare', locked: true, role: 'striker', power: 6, toughness: 12, reach: 2, every: 4, offer: 2 }),
  canopicSentry: card({ id: 'canopicSentry', name: 'Canopic Sentry', type: 'guardian', cost: 1, text: 'Bulwark, Toughness 3.', rarity: 'common', role: 'bulwark', toughness: 3 }),
  clayWarden: card({ id: 'clayWarden', name: 'Clay Warden', type: 'guardian', cost: 2, text: 'Bulwark, Toughness 5.', rarity: 'common', role: 'bulwark', toughness: 5 }),
  sandstoneSentinel: card({ id: 'sandstoneSentinel', name: 'Sandstone Sentinel', type: 'guardian', cost: 3, text: 'Bulwark, Toughness 8.', rarity: 'uncommon', role: 'bulwark', toughness: 8 }),
  stoneColossus: card({ id: 'stoneColossus', name: 'Stone Colossus', type: 'guardian', cost: 5, text: 'Offering 1. Bulwark, Toughness 14.', rarity: 'rare', locked: true, role: 'bulwark', toughness: 14, offer: 1 }),
  obeliskOfPlenty: card({ id: 'obeliskOfPlenty', name: 'Obelisk of Plenty', type: 'guardian', cost: 2, text: 'Totem: +1 Ankh every 4 ticks.', rarity: 'uncommon', role: 'totem', toughness: 4, every: 4, pulse: { ankh: 1 } }),
  ibisSeer: card({ id: 'ibisSeer', name: 'Ibis Seer', type: 'guardian', cost: 2, text: 'Totem: heals you 1 every 6 ticks.', rarity: 'common', role: 'totem', toughness: 3, every: 6, pulse: { heal: 1 } }),
  sunPriest: card({ id: 'sunPriest', name: 'Sun Priest', type: 'guardian', cost: 3, text: 'Totem: draws a card every 8 ticks.', rarity: 'rare', locked: true, role: 'totem', toughness: 3, every: 8, pulse: { draw: 1 } }),
  sunbeamLance: card({ id: 'sunbeamLance', name: 'Sunbeam Lance', type: 'spell', cost: 2, text: 'A bolt: speed 3, 4 damage.', rarity: 'common', projectile: { speed: 3, damage: 4 } }),
  dustDevil: card({ id: 'dustDevil', name: 'Dust Devil', type: 'spell', cost: 1, text: 'A slow whirl: speed 2, 3 damage.', rarity: 'common', projectile: { speed: 2, damage: 3 } }),
  searingGust: card({ id: 'searingGust', name: 'Searing Gust', type: 'spell', cost: 2, text: 'A fast gust: speed 4, 3 damage.', rarity: 'uncommon', projectile: { speed: 4, damage: 3 } }),
  solarFlare: card({ id: 'solarFlare', name: 'Solar Flare', type: 'spell', cost: 3, text: 'Burns everything within 3 cells for 5.', rarity: 'rare', locked: true, hit: { range: [1, 3], damage: 5 } }),
  shiftingSands: card({ id: 'shiftingSands', name: 'Shifting Sands', type: 'spell', cost: 1, text: 'Push the enemy 2 cells away.', rarity: 'common', effect: { kind: 'push', cells: 2 } }),
  pharaohsGambit: card({ id: 'pharaohsGambit', name: "Pharaoh's Gambit", type: 'spell', cost: 1, text: 'Draw 2 cards.', rarity: 'common', effect: { kind: 'draw', n: 2 } }),
  scribesInsight: card({ id: 'scribesInsight', name: "Scribe's Insight", type: 'spell', cost: 0, text: 'Draw 1 card.', rarity: 'common', effect: { kind: 'draw', n: 1 } }),
  oasisBlessing: card({ id: 'oasisBlessing', name: 'Oasis Blessing', type: 'spell', cost: 2, text: 'Heal 4.', rarity: 'common', effect: { kind: 'heal', n: 4 } }),
  scarabSurge: card({ id: 'scarabSurge', name: 'Scarab Surge', type: 'spell', cost: 0, text: 'Gain 3 Ankhs. Exiled after use.', rarity: 'uncommon', exile: true, effect: { kind: 'ankh', n: 3 } }),
  tombEcho: card({ id: 'tombEcho', name: 'Tomb Echo', type: 'spell', cost: 2, text: 'Return a fallen guardian to your hand.', rarity: 'rare', locked: true, effect: { kind: 'returnGuardian' } }),
  swapOfSands: card({ id: 'swapOfSands', name: 'Swap of Sands', type: 'spell', cost: 1, text: 'Trade places with your nearest guardian.', rarity: 'uncommon', effect: { kind: 'swap' } }),
  gildedRebuke: card({ id: 'gildedRebuke', name: 'Gilded Rebuke', type: 'spell', cost: 2, text: 'Heal 2 and draw 1.', rarity: 'uncommon', effect: { kind: 'healDraw', heal: 2, n: 1 } }),
  quicksandSnare: card({ id: 'quicksandSnare', name: 'Quicksand Snare', type: 'snare', cost: 1, text: 'The enemy is rooted for 3 ticks.', rarity: 'common', effect: { kind: 'root', ticks: 3 } }),
  mummysWrap: card({ id: 'mummysWrap', name: "Mummy's Wrap", type: 'snare', cost: 2, text: "The enemy's next strike is cancelled.", rarity: 'uncommon', effect: { kind: 'cancel' } }),
  spikedPit: card({ id: 'spikedPit', name: 'Spiked Pit', type: 'snare', cost: 1, text: 'The enemy takes 4 damage.', rarity: 'common', effect: { kind: 'damage', n: 4 } }),
  scarabSwarm: card({ id: 'scarabSwarm', name: 'Scarab Swarm', type: 'snare', cost: 2, text: '2 damage and rooted 2 ticks.', rarity: 'uncommon', locked: true, effect: { kind: 'damageRoot', n: 2, ticks: 2 } }),
  tombCollapse: card({ id: 'tombCollapse', name: 'Tomb Collapse', type: 'snare', cost: 3, text: 'The enemy is knocked down.', rarity: 'rare', locked: true, effect: { kind: 'knockdown' } }),
  sandTrap: card({ id: 'sandTrap', name: 'Sand Trap', type: 'snare', cost: 1, text: 'The enemy loses 2 guard.', rarity: 'common', effect: { kind: 'guardLoss', n: 2 } }),
};

export const ANKH_MAX = 8;
export const HAND_MAX = 7;
export const GUARDIAN_MAX = 3;
export const DECK_MIN = 15;
export const START_HAND = 5;

/** Two starting decks of 20 (the Hearth lets you choose). */
export const STARTER_DECKS = {
  aggressive: { name: 'Aggressive', text: 'Strikers and bolts.', cards: ['duneJackal', 'duneJackal', 'duneJackal', 'scorpionScout', 'scorpionScout', 'desertHound', 'desertHound', 'sunbeamLance', 'sunbeamLance', 'dustDevil', 'dustDevil', 'shiftingSands', 'pharaohsGambit', 'scribesInsight', 'spikedPit', 'spikedPit', 'quicksandSnare', 'canopicSentry', 'oasisBlessing', 'sandTrap'] },
  defensive: { name: 'Defensive', text: 'Bulwarks, totems and snares.', cards: ['canopicSentry', 'canopicSentry', 'clayWarden', 'clayWarden', 'clayWarden', 'ibisSeer', 'ibisSeer', 'duneJackal', 'duneJackal', 'oasisBlessing', 'oasisBlessing', 'pharaohsGambit', 'scribesInsight', 'sunbeamLance', 'quicksandSnare', 'quicksandSnare', 'spikedPit', 'sandTrap', 'dustDevil', 'shiftingSands'] },
};
/** Cards that are in the pool from the first run (the rest cost Embers at the Shrine). */
export const isStarterCard = (/** @type {string} */ id) => !CARDS[id].locked;
export const CARD_UNLOCK_COST = { common: 8, uncommon: 15, rare: 25 };

/** The move definition a card makes when played (a normal move on the tick timeline: usually 2/1/2). @param {string} cardId */
export function cardMove(cardId) {
  const c = CARDS[cardId];
  /** @type {any} */
  const m = {
    id: `card:${cardId}`, name: c.name, text: `${c.cost} Ankh. ${c.text}`, kind: c.hit || c.projectile ? 'strike' : 'utility', cost: 0, ankhCost: c.cost, startup: 2, active: 1, recovery: 2,
    hit: null, motion: [], posture: 'stand', tags: [], rarity: c.rarity, classId: 'duelist', card: cardId,
  };
  if (c.projectile) { m.hit = { range: [1, 10], height: 'mid', damage: c.projectile.damage, guardDamage: 1, hitstun: 3, blockstun: 2, knockback: 0 }; m.tags = ['projectile']; m.projectile = { speed: c.projectile.speed, life: 5 }; }
  if (c.hit) m.hit = { range: c.hit.range, height: 'mid', damage: c.hit.damage, guardDamage: 2, hitstun: 5, blockstun: 3, knockback: 1 };
  if (c.type === 'guardian') m.params = [{ key: 'offset', options: [1, 2] }];
  if (c.type === 'snare') m.params = [{ key: 'offset', options: [1, 2, 3, 4] }];
  return m;
}
