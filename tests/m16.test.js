import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayNumber, dailySeed, dailyConfig, dailyMeta, emojiLine, shareText, resultOf, finishDaily, hasScored, streakOf, DAILY_EMBERS } from '../src/core/daily.js';
import { createRun, finishBattle } from '../src/core/run.js';
import { createMeta, bonuses, classOf } from '../src/core/meta.js';
import { utcDate, msToNextDaily } from '../src/platform/clock.js';
import { CHARACTERS } from '../src/data/hearth.js';

const mkRun = (date, character, mod, practice = false) => createRun(dailySeed(date), dailyMeta(character), { heatLevels: [mod], daily: { date, modifier: mod, practice } });

test('the seed is daily-YYYY-MM-DD and the config depends on the date alone', () => {
  assert.equal(dailySeed('2026-12-09'), 'daily-2026-12-09');
  assert.deepEqual(dailyConfig('2026-12-09'), dailyConfig('2026-12-09'));
  const c = dailyConfig('2026-12-09');
  assert.ok(CHARACTERS.some((x) => x.built && x.id === c.character));
  assert.ok(c.modifier >= 1 && c.modifier <= 10);
  const seen = new Set(); for (let d = 1; d < 28; d++) seen.add(dailyConfig(`2027-01-${String(d).padStart(2, '0')}`).character);
  assert.ok(seen.size >= 3, 'characters vary day to day');
});

test('everyone gets the same run: same map, same character, base stats even with a rich Hearth', () => {
  const rich = createMeta(); rich.upgrades = { yardHp: 5 }; rich.embers = 999;
  const cfg = dailyConfig('2026-12-09');
  const a = mkRun('2026-12-09', cfg.character, cfg.modifier), b = mkRun('2026-12-09', cfg.character, cfg.modifier);
  assert.deepEqual(a.map, b.map);
  assert.equal(a.classId, cfg.character);
  assert.equal(a.base.hp, bonuses(dailyMeta(cfg.character)).hp);
  assert.ok(a.base.hp < bonuses(rich).hp, 'Hearth upgrades are ignored');
  assert.equal(classOf(dailyMeta(cfg.character)), cfg.character);
});

test('only the day\'s own modifier applies, not the lower ones', () => {
  const r = mkRun('2026-12-09', 'fighter', 4);
  assert.deepEqual(r.heatLevels, [4]);
  const base = createRun('x', createMeta(), {});
  assert.equal(r.hp, base.hp, 'no Weary Start');
});

test('one scored attempt a day: +5 Embers once, the streak counts days, practice scores nothing', () => {
  const m = createMeta();
  const run = mkRun('2026-12-09', 'fighter', 2); run.over = { won: false, embers: 0 }; run.log = [{ act: 1, type: 'fight', won: true, perfect: true }, { act: 1, type: 'fight', won: false, perfect: false }];
  const r = finishDaily(m, run);
  assert.equal(r.scored, true); assert.equal(m.embers, DAILY_EMBERS); assert.equal(hasScored(m, '2026-12-09'), true);
  const again = mkRun('2026-12-09', 'fighter', 2); again.over = { won: false, embers: 0 };
  assert.equal(finishDaily(m, again).scored, false); assert.equal(m.embers, DAILY_EMBERS);
  const next = mkRun('2026-12-10', 'fighter', 2); next.over = { won: true, embers: 0 };
  finishDaily(m, next);
  assert.equal(streakOf(m, '2026-12-10'), 2);
  assert.equal(streakOf(m, '2026-12-13'), 0, 'a gap breaks it');
  const p = mkRun('2026-12-11', 'fighter', 2, true); p.over = { won: true, embers: 0 };
  assert.equal(finishDaily(m, p).scored, false);
});

test('share text matches the spec format and has no personal data', () => {
  const log = [{ act: 1, type: 'fight', won: true, perfect: false }, { act: 1, type: 'fight', won: true, perfect: true }, { act: 1, type: 'elite', won: true, perfect: false }, { act: 1, type: 'boss', won: true, perfect: false }, { act: 2, type: 'fight', won: true, perfect: false }, { act: 2, type: 'fight', won: false, perfect: false }];
  assert.equal(emojiLine(log, false), '⚔️⭐👑🐉 ⚔️💀');
  assert.ok(emojiLine(log.slice(0, 4), true).endsWith('🏆'));
  const run = mkRun('2026-12-09', 'contestant', 3); run.over = { won: false, embers: 0 }; run.act = 2; run.stats.floors = 13; run.stats.damageTaken = 41; run.stats.turns = 87; run.log = log;
  const t = shareText(resultOf(run));
  const lines = t.split('\n');
  assert.equal(lines[0], 'Stick and Poke · Daily 2026-12-09');
  assert.match(lines[1], /^The Contestant · reached Act 2, floor 5/);
  assert.equal(lines[3], 'Damage taken 41 · Turns 87');
});

test('the clock stays out of core: UTC date and the countdown come from platform/', () => {
  assert.equal(utcDate(new Date('2026-12-09T23:59:00Z')), '2026-12-09');
  assert.equal(msToNextDaily(new Date('2026-12-09T23:00:00Z')), 3600000);
  void finishBattle;
});

test('day arithmetic is exact across month and year ends', () => {
  assert.equal(dayNumber('1970-01-01'), 0);
  assert.equal(dayNumber('2026-12-10') - dayNumber('2026-12-09'), 1);
  assert.equal(dayNumber('2027-01-01') - dayNumber('2026-12-31'), 1);
  assert.equal(dayNumber('2028-03-01') - dayNumber('2028-02-28'), 2);
});
