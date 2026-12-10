// Dev tool: brute-force every puzzle and report how many solutions each has and the shortest one.
//   node tests/tools/solve.js            report all
//   node tests/tools/solve.js hg1 gp2    only these ids
//   add --print to show the shortest solution as paste-ready JS
import { ALL_PUZZLES } from '../../src/data/puzzles/index.js';
import { solve } from '../../src/core/puzzle.js';

const args = process.argv.slice(2);
const print = args.includes('--print');
const ids = args.filter((a) => !a.startsWith('--'));
for (const p of ALL_PUZZLES) {
  if (ids.length && !ids.includes(p.id)) continue;
  const sols = solve(p, 2000);
  const min = sols.length ? Math.min(...sols.map((s) => s.length)) : 0;
  const flag = sols.length === 0 ? 'NO SOLUTION' : sols.length > 60 ? 'too easy?' : 'ok';
  console.log(`${p.id} ${p.title}: ${sols.length} solutions, shortest ${min} turns (${flag})`);
  if (print && sols.length) {
    const best = sols.filter((s) => s.length === min).slice(0, 1)[0];
    console.log('  solution: ' + JSON.stringify(best.map((c) => (Object.keys(c.params).length ? c : { moveId: c.moveId }))));
  }
}
