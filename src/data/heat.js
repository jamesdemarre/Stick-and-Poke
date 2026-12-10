// @ts-check
// Heat levels (spec 18.5). Each level adds the next modifier and all lower ones stay on. Pure data; `core/heat.js` turns a
// level into numbers the run and the battle read.

/** @type {{level: number, id: string, name: string, text: string}[]} */
export const HEAT_LEVELS = [
  { level: 1, id: 'toughFoes', name: 'Tough Foes', text: 'Enemies have +15% HP.' },
  { level: 2, id: 'thinCamp', name: 'Thin Camp', text: 'Rests heal 20% instead of 30%.' },
  { level: 3, id: 'wolfPack', name: 'Wolf Pack', text: 'Elites appear more often, and each elite’s biggest move gains armor 1.' },
  { level: 4, id: 'highPrices', name: 'High Prices', text: 'Shop prices +25%.' },
  { level: 5, id: 'sharpSteel', name: 'Sharp Steel', text: 'Enemy strikes deal +1 damage.' },
  { level: 6, id: 'wearyStart', name: 'Weary Start', text: 'You start the run at 80% HP.' },
  { level: 7, id: 'furiousBosses', name: 'Furious Bosses', text: 'Bosses gain a third phase.' },
  { level: 8, id: 'fewerChoices', name: 'Fewer Choices', text: 'Reward screens offer 2 choices instead of 3.' },
  { level: 9, id: 'shortWind', name: 'Short Wind', text: 'You have 1 less max stamina.' },
  { level: 10, id: 'gauntlet', name: "Champion's Gauntlet", text: 'Every normal fight in Act 3 is an elite.' },
];
export const HEAT_MAX = 10;
