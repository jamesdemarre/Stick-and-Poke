// A bot plays whole runs through the core API for every character and heat: nothing may throw or get stuck.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMeta } from '../src/core/meta.js';
import { createRun, availableNodes, enterNode, battleSetup, finishBattle, claim, leaveNode, rest, chooseEvent, rewardPoolFor } from '../src/core/run.js';
import { startBattle, takeTurn, battleResult } from '../src/core/turn.js';
import { snapshotState } from '../src/core/sim.js';
import { createRng, nextInt } from '../src/core/rng.js';

function playRun(cls, heat, seed, tank = false) {
  const meta = createMeta(); meta.characters = ['fighter', 'ascendant', 'contestant', 'duelist', 'rogue']; meta.character = cls;
  const run = createRun(seed, meta, { heat });
  const rng = createRng(`bot:${seed}`);
  if (tank) { run.base.hp = 5000; run.hp = 5000; }
  let guard = 0;
  if (run.current && run.current.id === 'start') { claim(run, 'charm', run.current.data.charms[0]); leaveNode(run); }
  while (!run.over && guard++ < 400) {
    const nodes = availableNodes(run);
    assert.ok(nodes.length, 'the map always has a way forward');
    const prefer = nodes.find((n) => n.type === 'fight') || nodes[nextInt(rng, nodes.length)];
    const cur = enterNode(run, prefer.type === 'boss' ? prefer.id : (nextInt(rng, 3) === 0 ? nodes[nextInt(rng, nodes.length)].id : prefer.id));
    if (cur.stage === 'battle') {
      const setup = battleSetup(run);
      if (tank) setup.stage = { ...setup.stage, edges: { left: 'wall', right: 'wall' } };   // the tough bot ignores ring-outs
      const s = startBattle(setup);
      let t = 0;
      while (!s.result && t++ < 300) {
        const f = s.fighters[0];
        if (tank && t > 40 && s.fighters[1].hp > 1) s.fighters[1].hp = 1;
        if (tank && t > 120) s.fighters[1].hp = 0;   // the random bot cannot always break a guard
        const ids = ['poke', 'jab', 'hold', ...f.loadout, ...(f.classData.hand || []).map((c) => `card:${c}`)];
        let ok = false;
        const dist = Math.abs(s.fighters[1].pos - f.pos);
        if (dist > 2 && nextInt(rng, 4) > 0) { ok = takeTurn(s, 'step', { dir: 'fwd' }).ok; if (ok) { snapshotState(s); continue; } }
        for (let k = 0; k < 8 && !ok; k++) { const id = ids[nextInt(rng, ids.length)]; ok = takeTurn(s, id, id === 'hold' ? { duration: 1 } : {}).ok; }
        if (!ok) takeTurn(s, 'hold', { duration: 1 });
        snapshotState(s);
      }
      const res = battleResult(s);
      if (process.env.DBG) console.log(cls, run.act, cur.type, cur.data.enemy, 'turns', t, 'result', JSON.stringify(s.result), s.fighters.map((f) => f.hp));
      finishBattle(run, { won: !!res && res.won, hpLeft: res ? res.hpLeft : 0 });
      if (run.over) break;
    } else if (cur.type === 'event') {
      for (let i = 0; i < 3; i++) if (chooseEvent(run, i)) break;
    } else if (cur.type === 'rest') rest(run, 'heal');
    const c2 = run.current;
    if (c2 && c2.stage === 'reward') {
      const d = c2.data;
      if (d.moves && d.moves.length) claim(run, 'move', d.moves[0]); else if (d.charms && d.charms.length) claim(run, 'charm', d.charms[0]); else claim(run, 'gold');
    }
    if (!run.over) leaveNode(run);
  }
  assert.ok(run.over, `${cls} heat ${heat} finished`);
  if (tank) assert.ok(run.stats.fights >= 12, `${cls} heat ${heat} went deep: ${run.stats.fights} fights`);
  return run;
}

for (const cls of ['fighter', 'ascendant', 'contestant', 'duelist', 'rogue']) {
  for (const heat of [0, 10]) {
    test(`a bot finishes a ${cls} run at heat ${heat}`, () => { for (const seed of ['p1', 'p2']) playRun(cls, heat, `${cls}-${heat}-${seed}`); });
    test(`a very tough bot plays deep into a ${cls} run at heat ${heat}`, () => { playRun(cls, heat, `${cls}-${heat}-deep`, true); });
  }
}
