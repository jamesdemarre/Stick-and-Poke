// Dev tool: brute-force every puzzle and report how many solutions each has.
//   node tests/tools/solve.js
import { FIRST_STEPS } from '../../src/data/puzzles/firstSteps.js';
import { solve } from '../../src/core/puzzle.js';

for (const p of FIRST_STEPS) {
  const sols = solve(p);
  const flag = sols.length === 0 ? 'NO SOLUTION' : sols.length > 60 ? 'too easy?' : 'ok';
  console.log(`${p.id} ${p.title}: ${sols.length} solutions (${flag})`);
}
