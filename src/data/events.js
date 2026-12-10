// @ts-check
// Act 1 events (spec 7.5): short vignettes with visible outcomes. Outcomes are data; src/core/run.js applies them.
// Outcome keys: gold, hp (negative never kills: it stops at 1), gainMove ('random_common' | 'random_uncommon' | a move id),
// upgradeRandom (n), charm ('random'), fight (enemy id). `requires`: {gold, hp} the player must have.

/**
 * @typedef {{gold?: number, hp?: number, gainMove?: string, upgradeRandom?: number, charm?: 'random', fight?: string, winGold?: number}} Outcome
 * @typedef {{label: string, requires?: {gold?: number, hp?: number}, outcome: Outcome, result: string}} EventChoice
 * @typedef {{id: string, title: string, text: string, choices: EventChoice[]}} GameEvent
 */

/** @type {GameEvent[]} */
export const EVENTS = [
  { id: 'wishingWell', title: 'The Wishing Well of Bones', text: 'A well ringed with old bones. A voice in it offers a trade, and does not sound patient.',
    choices: [
      { label: 'Give 15 gold: upgrade a random move', requires: { gold: 15 }, outcome: { gold: -15, upgradeRandom: 1 }, result: 'The well swallows the coins. Your weapon feels sharper.' },
      { label: 'Give 5 HP: gain a random charm', requires: { hp: 6 }, outcome: { hp: -5, charm: 'random' }, result: 'A cold hand presses something into yours.' },
      { label: 'Leave', outcome: {}, result: 'You walk on. The well sighs.' },
    ] },
  { id: 'woundedSellsword', title: 'A Wounded Sellsword', text: 'He leans against a tree, bleeding, a good blade across his knees.',
    choices: [
      { label: 'Share your rations (-6 HP): learn Pommel Bash', requires: { hp: 7 }, outcome: { hp: -6, gainMove: 'pommelBash' }, result: 'He shows you how to use the pommel. Then he sleeps.' },
      { label: 'Rob him (+25 gold), then fight his dog', outcome: { gold: 25, fight: 'goblin' }, result: 'He was not alone, and the thing in the bushes is angry.' },
      { label: 'Leave', outcome: {}, result: 'You leave him to his luck.' },
    ] },
  { id: 'mirrorPool', title: 'The Mirror Pool', text: 'The water is perfectly still. Your reflection is a little taller than you.',
    choices: [
      { label: 'Drink: heal 10 HP', outcome: { hp: 10 }, result: 'It tastes of copper and cold mornings.' },
      { label: 'Smash the surface: +15 gold, -3 HP', requires: { hp: 4 }, outcome: { gold: 15, hp: -3 }, result: 'Coins fall out of the broken glass. So does a shard.' },
      { label: 'Leave', outcome: {}, result: 'Your reflection does not follow right away.' },
    ] },
  { id: 'hermitSmith', title: "The Hermit's Forge", text: 'A hermit hammers at nothing, then notices your staff.',
    choices: [
      { label: 'Pay 30 gold: upgrade a random move', requires: { gold: 30 }, outcome: { gold: -30, upgradeRandom: 1 }, result: 'Three blows and a hiss. Better.' },
      { label: 'Pay 20 gold: learn an uncommon move', requires: { gold: 20 }, outcome: { gold: -20, gainMove: 'random_uncommon' }, result: 'He teaches by hitting you, gently.' },
      { label: 'Leave', outcome: {}, result: 'He goes back to the nothing.' },
    ] },
  { id: 'toadMerchant', title: 'The Toad Merchant', text: 'A toad in a tiny hat sits on a crate. It speaks like an accountant.',
    choices: [
      { label: 'Sell some blood: -5 HP, +30 gold', requires: { hp: 6 }, outcome: { hp: -5, gold: 30 }, result: 'It counts the coins twice.' },
      { label: 'Buy a trinket: 40 gold for a random charm', requires: { gold: 40 }, outcome: { gold: -40, charm: 'random' }, result: 'It is warm. You do not ask why.' },
      { label: 'Leave', outcome: {}, result: 'The toad writes something down.' },
    ] },
  { id: 'crowParliament', title: 'A Parliament of Crows', text: 'Forty crows on a dead oak, all of them looking at your purse.',
    choices: [
      { label: 'Fight them (a crow): +25 gold if you win', outcome: { fight: 'crow', winGold: 25 }, result: 'They send their best.' },
      { label: 'Feed them 10 gold: heal 8 HP', requires: { gold: 10 }, outcome: { gold: -10, hp: 8 }, result: 'They bring you a berry and leave.' },
      { label: 'Leave', outcome: {}, result: 'The oak creaks as you go.' },
    ] },
  { id: 'collapsedCellar', title: 'A Collapsed Cellar', text: 'Half a farmhouse has fallen into its own cellar. Something glints below.',
    choices: [
      { label: 'Dig carefully: +20 gold', outcome: { gold: 20 }, result: 'Coins, mostly. A little rust.' },
      { label: 'Haul out the beams: -4 HP, learn a common move', requires: { hp: 5 }, outcome: { hp: -4, gainMove: 'random_common' }, result: 'Under the beams, a manual, water-stained but readable.' },
      { label: 'Leave', outcome: {}, result: 'Not worth the back.' },
    ] },
  { id: 'campfireStory', title: 'A Stranger’s Campfire', text: 'A stranger waves you over. The fire is warm. The stranger knows your name.',
    choices: [
      { label: 'Sleep by the fire: heal 8 HP', outcome: { hp: 8 }, result: 'You wake alone, and rested.' },
      { label: 'Listen to the stranger: upgrade a random move', outcome: { upgradeRandom: 1 }, result: 'It was a very long story. You learned something.' },
      { label: 'Leave', outcome: {}, result: 'You decline. The stranger nods, as if expected.' },
    ] },
];
