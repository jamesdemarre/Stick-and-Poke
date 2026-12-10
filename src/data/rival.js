// @ts-check
// Ser Dorian Vale, the Self-Appointed Champion (spec 18.4): signature moves, look and dialogue. Pure data.
import { em, hit } from './enemyHelpers.js';

export const RIVAL_NAME = 'Ser Dorian Vale';
export const RIVAL_LOOK = { skin: '#f0d2b4', cloth: '#b0182c', scale: 1.1, armor: '#d8dde8', hair: '#f4f0e0' };
export const RIVAL_EMBERS = 8;
export const RIVAL_MAX_LEVEL = 5;
export const CONFUSED_TEXT = "He couldn't make sense of your cards, so he'll just stab you.";

/** His own moves. */
export const VALE_MOVES = {
  gloriousThrust: em({ id: 'gloriousThrust', name: 'Glorious Thrust', text: 'A long lunging rapier thrust.', startup: 3, active: 1, recovery: 3, motion: [1], hit: hit([2, 3], 'mid', 4, 2, 5, 2, 1) }),
  capeFlourish: em({ id: 'capeFlourish', name: 'Cape Flourish', text: 'A dramatic swirl of the cape that parries strikes.', kind: 'parry', startup: 1, active: 2, recovery: 3 }),
  championsRiposte: em({ id: 'championsRiposte', name: "Champion's Riposte", text: 'A quick counter-stab at close range.', startup: 2, active: 1, recovery: 3, hit: hit([1, 1], 'mid', 5, 2, 5, 2, 0) }),
};

/** Vale's Gambit: his legendary move, a shared player move once the rivalry is settled. */
export const VALES_GAMBIT = {
  valesGambit: {
    id: 'valesGambit', name: "Vale's Gambit", text: 'A showy feint into a heavy thrust. Armor 1 while winding up.', kind: 'strike', cost: 3, startup: 4, active: 1, recovery: 4, armor: 1,
    motion: [1], posture: 'stand', tags: [], rarity: 'rare', classId: 'core',
    hit: hit([1, 2], 'mid', 8, 4, 6, 3, 2), upgrades: [{ hit: { damage: 10 } }, { startup: 3 }],
  },
};

/**
 * Lines he says before ('before') and after ('after') a fight. `if` keys: cls (class id), level (exact), minWins/maxWins (times beaten),
 * last ('won'|'lost' the last fight between you), killedBy (enemy id that ended your last run), heatGte, outcome (after: 'won'|'lost'),
 * usedFeared (you used a move he studied), act, first (no history yet). The most specific matching line is chosen.
 */
export const RIVAL_LINES = [
  // before: first meeting
  { when: 'before', if: { first: true }, text: 'You! Yes, you. I am Ser Dorian Vale, and I have decided you will be my practice.' },
  { when: 'before', if: { first: true, act: 1 }, text: "Do not be alarmed. Most people can't tell a champion from a bandit until it's too late." },
  { when: 'before', if: { first: true, act: 2 }, text: 'Another act, another stage for my legend. Do try to keep up.' },
  { when: 'before', if: { first: true, act: 3 }, text: 'Last act, and still on your feet. Admirable. Irritating, but admirable.' },
  // before: by class
  { when: 'before', if: { cls: 'fighter' }, text: 'A stick. You fight with a stick. And I have a jewelled rapier. Sigh.' },
  { when: 'before', if: { cls: 'ascendant' }, text: 'Glowing hands do not impress me. My cape glows plenty in the right light.' },
  { when: 'before', if: { cls: 'contestant' }, text: 'A crowd-pleaser! Wonderful. I shall give them a better show.' },
  { when: 'before', if: { cls: 'duelist' }, text: 'Cards? I read your cards once. Then I read a book about swords instead.' },
  { when: 'before', if: { cls: 'rogue' }, text: 'Thrown coins and a cloak? Ser Vale does not duck for pocket change.' },
  // before: history
  { when: 'before', if: { last: 'lost' }, text: 'Back for more? I do admire persistence. I admire myself more.' },
  { when: 'before', if: { last: 'won' }, text: 'Last time was a fluke. A glorious, one-time fluke.' },
  { when: 'before', if: { last: 'won', minWins: 2 }, text: "Stop winning. It's undignified for both of us." },
  { when: 'before', if: { minWins: 3 }, text: 'Fine. You are a worthy rival. Do not tell anyone I said that.' },
  { when: 'before', if: { minWins: 4 }, text: 'This is it. The fight where I stop being the underdog in my own story.' },
  { when: 'before', if: { level: 5 }, text: 'Level five of me. I trained for a year. Mostly posing, but still.' },
  { when: 'before', if: { level: 2 }, text: "I've been studying you. Properly. With notes." },
  { when: 'before', if: { level: 3 }, text: 'I have improved. You may applaud.' },
  // before: what killed you
  { when: 'before', if: { killedBy: 'goblin' }, text: 'A goblin? You lost to a goblin? And you dare stand in front of me?' },
  { when: 'before', if: { killedBy: 'wolf' }, text: 'Lost to a wolf, I hear. Sit. Stay. Good.' },
  { when: 'before', if: { killedBy: 'warden' }, text: 'The Warden bested you. Do not worry, I would also have lost, had I been there. Which I was not. On purpose.' },
  { when: 'before', if: { killedBy: 'wyrm' }, text: 'The Wyrm took you? That is MY nemesis. Nobody tell it I said so.' },
  { when: 'before', if: { killedBy: 'witchQueen' }, text: 'The Witch-Queen got you too. Everyone is so unfairly talented.' },
  // before: heat
  { when: 'before', if: { heatGte: 5 }, text: 'The air is hot and the odds are poor. Marvellous. Let us make it a spectacle.' },
  { when: 'before', if: { heatGte: 9 }, text: 'You volunteer for MORE danger? Reckless. I like it. I will still win.' },
  // before: generic
  { when: 'before', if: {}, text: 'Stand back. History is about to be made, mostly by me.' },
  { when: 'before', if: {}, text: 'I shall be quick. My cape is freshly pressed.' },
  { when: 'before', if: {}, text: 'En garde! Or whatever your people say.' },
  // before: used a feared move last time
  { when: 'before', if: { usedFeared: true }, text: "Ah, that move again. I studied it. I'm fully prepared. Mostly." },

  // after: he wins
  { when: 'after', if: { outcome: 'lost' }, text: 'Ha! Another victory for the Champion. Do take notes.' },
  { when: 'after', if: { outcome: 'lost', cls: 'duelist' }, text: 'Your cards fell. Mine, if you will recall, are made of steel.' },
  { when: 'after', if: { outcome: 'lost', level: 5 }, text: 'A year of training, and it paid off. Perfectly. As expected.' },
  { when: 'after', if: { outcome: 'lost', minWins: 1 }, text: 'One win each? No. The ledger is MINE now.' },
  { when: 'after', if: { outcome: 'lost', heatGte: 5 }, text: 'In this heat, even my sweat looks heroic.' },
  // after: you win
  { when: 'after', if: { outcome: 'won' }, text: "Impossible! The cape... was caught on something. That's all." },
  { when: 'after', if: { outcome: 'won', first: true }, text: 'A lucky strike! Lucky! Do not get used to it.' },
  { when: 'after', if: { outcome: 'won', minWins: 2 }, text: 'Again?! Next time I bring a bigger rapier.' },
  { when: 'after', if: { outcome: 'won', cls: 'fighter' }, text: 'Beaten by a stick. Write that down somewhere I will never read.' },
  { when: 'after', if: { outcome: 'won', cls: 'rogue' }, text: 'Pelted with coins! The indignity! Keep the change, I suppose.' },
  { when: 'after', if: { outcome: 'won', usedFeared: true }, text: 'You used the move I studied! How rude. It was a very good move.' },
  { when: 'after', if: { outcome: 'won', heatGte: 7 }, text: 'You beat me in THIS heat? You are insufferable. Truly. Continue.' },
  { when: 'after', if: { outcome: 'won', level: 4 }, text: "I'm... this close. One more attempt. Please. For my pride." },
  { when: 'after', if: { outcome: 'won', act: 3 }, text: 'At the mountain itself. Go, then. Slay your dragon. Slowly, so I might catch up.' },
];

/** The Rivalry Settled epilogue. */
export const EPILOGUE = [
  'Ser Vale kneels in the ash, rapier across his knees, cape ruined for the first time in his life.',
  '"Enough," he says. "You are no practice. You are the rival I was meant to have."',
  'He pulls a thin, glittering blade from his belt and offers it hilt first. "My Gambit. It never worked on you. It might work for you."',
  'He grins, nearly sincere. "Do try to win. I would hate for this to have been for nothing."',
];
