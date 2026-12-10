import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALL_PUZZLES, CHAPTERS } from '../src/data/puzzles/index.js';
import { startPuzzle, evaluate, scriptAi, solve } from '../src/core/puzzle.js';
import { takeTurn } from '../src/core/turn.js';
import { createMeta } from '../src/core/meta.js';
import { starsFor, recordPuzzle, progressOf, puzzleSkeleton, FIRST_STAR_EMBERS } from '../src/core/puzzleProgress.js';

test('30 puzzles in 7 chapters with the spec sizes', () => {
  assert.equal(ALL_PUZZLES.length, 30);
  assert.deepEqual(CHAPTERS.map((c) => c.puzzles.length), [6, 4, 4, 4, 4, 4, 4]);
  assert.equal(new Set(ALL_PUZZLES.map((p) => p.id)).size, 30);
  for (const p of ALL_PUZZLES) assert.ok(p.title && p.text && p.hint && p.solution.length >= 1, p.id);
});

test('every puzzle solution achieves its goal, within the turn limit', () => {
  for (const p of ALL_PUZZLES) {
    const s = startPuzzle(p);
    const startHp = s.fighters[0].hp;
    const ai = scriptAi(p);
    let res = 'ongoing';
    for (const c of p.solution) { assert.equal(takeTurn(s, c.moveId, c.params || {}, { ai }).ok, true, p.id); res = evaluate(s, p, startHp); if (res !== 'ongoing') break; }
    assert.equal(res, 'won', `${p.id} solution does not win`);
    assert.ok(p.solution.length <= p.goal.turns, p.id);
  }
});

test('solver: every puzzle has a solution, none is trivially easy, and the stored solution is a shortest one', () => {
  for (const p of ALL_PUZZLES) {
    const sols = solve(p, 200);
    assert.ok(sols.length >= 1, `${p.id} has no solution`);
    assert.ok(sols.length <= 60, `${p.id} is too easy (${sols.length} solutions)`);
    assert.equal(Math.min(...sols.map((x) => x.length)), p.solution.length, `${p.id} stored solution is not the shortest`);
  }
});

test('stars: hint caps at 1, no hint is 2, no hint in the fewest turns is 3', () => {
  assert.equal(starsFor({ hintUsed: true, turns: 1, minTurns: 1 }), 1);
  assert.equal(starsFor({ hintUsed: false, turns: 3, minTurns: 2 }), 2);
  assert.equal(starsFor({ hintUsed: false, turns: 2, minTurns: 2 }), 3);
});

test('rewards: +2 Embers on the first star only, best stars kept, chapter completion unlocks one Weaponsmith move once', () => {
  const m = createMeta();
  const ch = CHAPTERS[1];
  const [a, ...rest] = ch.puzzles;
  const r1 = recordPuzzle(m, a, ch, { hintUsed: true, turns: 9 });
  assert.equal(r1.stars, 1); assert.equal(r1.embers, FIRST_STAR_EMBERS); assert.equal(m.embers, 2);
  const r2 = recordPuzzle(m, a, ch, { hintUsed: false, turns: a.solution.length });
  assert.equal(r2.embers, 0); assert.equal(m.embers, 2); assert.equal(progressOf(m).stars[a.id], 3);
  recordPuzzle(m, a, ch, { hintUsed: true, turns: 9 });
  assert.equal(progressOf(m).stars[a.id], 3, 'a worse run never lowers the stars');
  const before = m.unlockedMoves.length;
  let last;
  for (const p of rest) last = recordPuzzle(m, p, ch, { hintUsed: false, turns: 9 });
  assert.equal(last.chapterDone, true);
  assert.ok(last.unlocked && m.unlockedMoves.includes(last.unlocked));
  assert.equal(m.unlockedMoves.length, before + 1);
  const again = recordPuzzle(m, a, ch, { hintUsed: false, turns: 1 });
  assert.equal(again.unlocked, null, 'only once');
});

test('dev export: a skeleton with the setup in it', () => {
  const t = puzzleSkeleton(ALL_PUZZLES[0].setup);
  assert.match(t, /enemyScript/); assert.match(t, /puzzle-fs1/); assert.match(t, /solution: \[\]/);
});
