// @ts-check
// Daily Challenge (spec 18.1). One fixed run per day, the same for every player: the seed is `daily-YYYY-MM-DD` (UTC date, read
// in platform/clock.js and passed in; core never reads the clock). Base stats only (Hearth upgrades are ignored), a character
// chosen by the day's seed from all built characters, and one Heat modifier on its own.
import { createRng, nextInt } from './rng.js';
import { createMeta } from './meta.js';
import { CHARACTERS } from '../data/hearth.js';
import { HEAT_LEVELS } from '../data/heat.js';

export const DAILY_EMBERS = 5;
/** Days since 1970-01-01 for a YYYY-MM-DD string (pure arithmetic: core never touches the clock or Date). @param {string} d */
export function dayNumber(d) {
  const [y0, m, day] = d.split('-').map(Number);
  const y = m <= 2 ? y0 - 1 : y0;
  const era = Math.floor(y / 400), yoe = y - era * 400;
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + day - 1;
  return era * 146097 + yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy - 719468;
}

/** @param {string} date */
export const dailySeed = (date) => `daily-${date}`;
export const isDate = (/** @type {string} */ d) => /^\d{4}-\d{2}-\d{2}$/.test(d);

/** Today's character and modifier, from the seed alone. @param {string} date @returns {{seed: string, character: string, modifier: number}} */
export function dailyConfig(date, builtIds = CHARACTERS.filter((c) => c.built).map((c) => c.id)) {
  const rng = createRng(`${dailySeed(date)}:config`);
  const character = builtIds[nextInt(rng, builtIds.length)];
  const modifier = 1 + nextInt(rng, HEAT_LEVELS.length);
  return { seed: dailySeed(date), character, modifier };
}

/** A save-less meta: the day's character on base stats with the default kit (Hearth upgrades ignored). @param {string} character */
export function dailyMeta(character) {
  const m = createMeta();
  m.characters = ['fighter', character];
  m.character = character;
  return m;
}

/** @typedef {{date: string, character: string, modifier: number, won: boolean, reached: string, line: string, damage: number, turns: number}} DailyResult */

const SYMBOL = { fight: '\u2694\uFE0F', perfect: '\u2B50', elite: '\uD83D\uDC51', boss: '\uD83D\uDC09', lost: '\uD83D\uDC80', won: '\uD83C\uDFC6' };

/** The emoji line: one symbol per fight, a space between acts. @param {{act: number, type: string, won: boolean, perfect: boolean}[]} log @param {boolean} runWon */
export function emojiLine(log, runWon) {
  let out = '';
  let act = 1;
  for (const e of log) {
    if (e.act !== act) { out += ' '; act = e.act; }
    out += !e.won ? SYMBOL.lost : e.type === 'boss' ? SYMBOL.boss : e.type === 'elite' ? SYMBOL.elite : e.perfect ? SYMBOL.perfect : SYMBOL.fight;
  }
  return runWon ? `${out} ${SYMBOL.won}` : out;
}

/** Build a result from a finished daily run. @param {any} run */
export function resultOf(run) {
  const won = !!(run.over && run.over.won);
  const floors = run.stats.floors % 8 || 8;
  const act = run.act || 1;
  return {
    date: run.daily.date, character: run.classId || 'fighter', modifier: run.daily.modifier, won,
    reached: won ? 'won the run' : `reached Act ${act}, floor ${floors}`,
    line: emojiLine(run.log || [], won), damage: run.stats.damageTaken || 0, turns: run.stats.turns || 0,
  };
}

/** The text to copy and share: no personal data. @param {DailyResult} r */
export function shareText(r) {
  const name = (CHARACTERS.find((c) => c.id === r.character) || { name: r.character }).name;
  return `Stick and Poke \u00B7 Daily ${r.date}\n${name} \u00B7 ${r.reached} ${r.won ? SYMBOL.won : SYMBOL.lost}\n${r.line}\nDamage taken ${r.damage} \u00B7 Turns ${r.turns}`;
}

/** @param {any} m */
const store = (m) => (m.daily ||= { results: {}, streak: 0, lastDate: null });

/** Has today's scored attempt been used? @param {any} meta @param {string} date */
export const hasScored = (meta, date) => !!store(meta).results[date];

/** The streak of consecutive days completed, ending today or yesterday. @param {any} meta @param {string} today */
export function streakOf(meta, today) {
  const d = store(meta);
  if (!d.lastDate) return 0;
  const gap = dayNumber(today) - dayNumber(d.lastDate);
  return gap <= 1 ? d.streak : 0;
}

/** Record a finished daily run: the first one of a day is the scored attempt (+5 Embers, streak); later ones are practice. @param {any} meta @param {any} run @returns {{scored: boolean, embers: number, result: DailyResult}} */
export function finishDaily(meta, run) {
  if (run.banked) return { scored: false, embers: 0, result: resultOf(run) };
  run.banked = true;
  const d = store(meta);
  const result = resultOf(run);
  if (run.daily.practice || d.results[result.date]) return { scored: false, embers: 0, result };
  d.results[result.date] = result;
  const gap = d.lastDate ? dayNumber(result.date) - dayNumber(d.lastDate) : 99;
  d.streak = gap === 1 ? d.streak + 1 : 1;
  d.lastDate = result.date;
  meta.embers += DAILY_EMBERS;
  return { scored: true, embers: DAILY_EMBERS, result };
}
