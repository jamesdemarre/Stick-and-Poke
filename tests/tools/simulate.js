// Balance harness (spec M8). Not part of `npm test`. Usage:
//   node tests/tools/simulate.js [runs=100] [--hearth=none|core|max] [--seed=name] [--bot=skilled|lookahead|preview] [--mistakes=0.3]
// Bots: 'lookahead' plays each turn on a clone (it sees the enemy's next answer: stronger than any player); 'skilled' is that bot
// but plays a random legal move on a fraction of turns (a fallible expert, the default calibration target); 'preview' only
// uses the ghost preview() and stops at the enemy's next choice (a naive player).
// A greedy bot plays whole runs. In a battle it asks preview() (the same sim as the real fight) for every legal choice and
// takes the best outcome. Between fights it follows a few plain rules. It reports win rates per act, HP lost per enemy,
// the most and least picked moves, and Embers per run.
import { createRun, availableNodes, enterNode, battleSetup, finishBattle, claim, leaveNode, buy, buyService, rest, chooseEvent, canChoose, setLoadout, upgradable, maxHp, ACTS } from '../../src/core/run.js';
import { createMeta, bankRun, buyUpgrade } from '../../src/core/meta.js';
import { startBattle, takeTurn, battleResult, AI_OPTS } from '../../src/core/turn.js';
import { preview } from '../../src/core/preview.js';
import { cloneState } from '../../src/core/battleState.js';
import { commitChoice, runUntilHalt } from '../../src/core/sim.js';
import { getMoveDef } from '../../src/core/moves.js';
import { createRng, nextInt } from '../../src/core/rng.js';
import { FIGHTER_MOVES } from '../../src/data/moves.fighter.js';
import { CHARMS } from '../../src/data/charms.js';
import { EVENTS } from '../../src/data/events.js';
import { ENEMIES } from '../../src/data/enemies.act1.js';
import { UPGRADES } from '../../src/data/hearth.js';

const args = process.argv.slice(2);
const N = Number(args.find((a) => /^\d+$/.test(a)) || 100);
const flag = (k, d) => (args.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=')[1];
const HEARTH = flag('hearth', 'none');
const SEED = flag('seed', 'sim');
const BOT = flag('bot', 'skilled');
const MISTAKES = Number(flag('mistakes', '0.1'));   // chance per turn that the skilled bot plays a random legal move instead of its best

/** Every parameter variant of a move the bot is willing to try. */
function variants(id) {
  if (id === 'hold') return [1, 2, 3].map((duration) => ({ duration }));
  if (id === 'step' || id === 'dash') return [{ dir: 'fwd' }, { dir: 'back' }];
  if (id === 'guard') return ['stand', 'crouch'].flatMap((stance) => [1, 2, 3, 4].map((duration) => ({ stance, duration })));
  if (id === 'vault') return [0, 1, 2].map((cells) => ({ cells }));
  if (id === 'collarGrab') return [{ dir: 'fwd' }, { dir: 'back' }];
  return [{}];
}

/**
 * Greedy battle policy: for every legal choice, play the turn on a clone (the same sim as the ghost preview, run on until the
 * enemy has also answered, so it sees one enemy decision further than preview() can) and take the best-scoring outcome.
 * Attacks are favoured so the bot never dances forever.
 */
function choose(s, usage, rng) {
  if (BOT === 'preview') return choosePreview(s, usage, rng);
  const me = s.fighters[0];
  const slip = BOT === 'skilled' && nextInt(rng, 1000) < MISTAKES * 1000;
  const dist = Math.abs(s.fighters[1].pos - me.pos);
  let best = null;
  for (const id of ['hold', 'step', 'guard', ...me.loadout]) {
    const def = getMoveDef(me, id);
    for (const params of variants(id)) {
      const n = cloneState(s);
      const r = takeTurn(n, id, params);
      if (!r.ok) continue;
      const dFoe = s.fighters[1].hp - n.fighters[1].hp, dMe = s.fighters[0].hp - n.fighters[0].hp;
      const distAfter = Math.abs(n.fighters[1].pos - n.fighters[0].pos);
      const score = slip ? nextInt(rng, 1000) : -3 * dMe + 2 * dFoe + (n.result ? (n.result.winner === 'player' ? 100 : -100) : 0) + nextInt(rng, 3)
        + (dist > 2 ? dist - distAfter : 0) + (def && def.hit ? 2 : 0) - (id === 'hold' ? 2 : 0);
      if (best === null || score > best.score) best = { score, id, params };
    }
  }
  best = best || { id: 'hold', params: { duration: 1 } };
  usage[best.id] = (usage[best.id] || 0) + 1;
  return best;
}

/**
 * The spec's bot: only preview() (the ghost) is used, so it sees what the ghost shows and nothing past the enemy's next choice.
 * @param {*} s @param {*} usage @param {*} rng
 */
function choosePreview(s, usage, rng) {
  const me = s.fighters[0];
  const dist = Math.abs(s.fighters[1].pos - me.pos);
  let best = null;
  for (const id of ['hold', 'step', 'guard', ...me.loadout]) {
    const def = getMoveDef(me, id);
    for (const params of variants(id)) {
      const p = preview(s, { moveId: id, params });
      if (!p.ok) continue;
      const dFoe = p.before[1].hp - p.after[1].hp, dMe = p.before[0].hp - p.after[0].hp;
      const last = p.frames.length ? p.frames[p.frames.length - 1].fighters : null;
      const distAfter = last ? Math.abs(last[1].pos - last[0].pos) : dist;
      const score = -3 * dMe + 2 * dFoe + 0.3 * (p.advantage || 0) + nextInt(rng, 3)
        + (dist > 2 ? dist - distAfter : 0) + (def && def.hit ? 2 : 0) - (id === 'hold' ? 2 : 0) - (id === 'step' ? 0.5 : 0);
      if (best === null || score > best.score) best = { score, id, params };
    }
  }
  best = best || { id: 'hold', params: { duration: 1 } };
  usage[best.id] = (usage[best.id] || 0) + 1;
  return best;
}

function fightOne(run, stats, usage) {
  const s = startBattle(battleSetup(run), AI_OPTS);
  const enemy = run.current.data.enemy;
  const rng = createRng(`bot:${s.rng.s ? '' : ''}${run.seed}:${run.stats.fights}`);
  let guard = 0;
  while (!s.result && guard++ < 200) {
    const c = choose(s, usage, rng);
    commitChoice(s, 'player', c.id, c.params);
    runUntilHalt(s, 'live', AI_OPTS);
  }
  const res = battleResult(s) || { won: false, hpLeft: 0 };
  const rec = stats.perEnemy[enemy] || (stats.perEnemy[enemy] = { fights: 0, wins: 0, hpLost: 0 });
  rec.fights += 1; rec.hpLost += Math.max(0, run.hp - res.hpLeft); if (res.won) rec.wins += 1;
  finishBattle(run, { won: res.won, hpLeft: res.hpLeft });
}

const RANK = { common: 1, uncommon: 2, rare: 3 };
const value = (run, id) => (RANK[FIGHTER_MOVES[id].rarity] || 1) + (run.upgrades[id] || 0) * 0.8 + (FIGHTER_MOVES[id].hit ? 0.5 : 0);
function tidyLoadout(run) {
  const sorted = [...run.collection].sort((a, b) => value(run, b) - value(run, a));
  setLoadout(run, sorted.slice(0, run.base.slots));
}

function claimRewards(run, cur) {
  const d = cur.data;
  if (d.charms) claim(run, 'charm', d.charms[0]);
  if (d.moves && !d.movePicked) {
    const up = upgradable(run).sort((a, b) => value(run, b) - value(run, a))[0];
    const best = [...d.moves].sort((a, b) => value(run, b) - value(run, a))[0];
    if (!best && !up) { tidyLoadout(run); return; }
    if (up && (!best || (cur.type === 'fight' && run.upgrades[up] === undefined && value(run, up) >= value(run, best)))) claim(run, 'upgrade', up);
    else if (best) claim(run, 'move', best);
  }
  tidyLoadout(run);
}

function visit(run, node, stats, usage) {
  const cur = enterNode(run, node.id);
  if (cur.stage === 'battle') {
    fightOne(run, stats, usage);
    if (!run.over) claimRewards(run, run.current);
  } else if (node.type === 'rest') {
    if (run.hp < maxHp(run) * 0.75) rest(run, 'heal');
    else { const up = upgradable(run).sort((a, b) => value(run, b) - value(run, a))[0]; if (up) rest(run, 'upgrade', up); else rest(run, 'heal'); }
  } else if (node.type === 'treasure') claim(run, 'charm', cur.data.charms[0]);
  else if (node.type === 'shop') {
    const d = cur.data;
    for (const c of [...d.charms].sort((a, b) => b.price - a.price)) buy(run, 'charm', c.id);
    const up = upgradable(run).sort((a, b) => value(run, b) - value(run, a))[0];
    if (up) buyService(run, 'upgrade', up);
    if (run.hp < maxHp(run) * 0.6) buyService(run, 'heal');
    for (const m of [...d.moves].sort((a, b) => value(run, b.id) - value(run, a.id))) if (run.gold >= m.price + 30) buy(run, 'move', m.id);
    tidyLoadout(run);
  } else if (node.type === 'event') {
    const ev = EVENTS.find((e) => e.id === cur.data.event);
    const idx = ev.choices.findIndex((c) => canChoose(run, c) && !(c.outcome.hp && c.outcome.hp < 0 && run.hp < 14));
    const r = chooseEvent(run, idx >= 0 ? idx : ev.choices.length - 1);
    if (r && r.fight) { fightOne(run, stats, usage); if (!run.over) { claimRewards(run, run.current); } }
  }
  if (!run.over) leaveNode(run); else if (run.current) run.current = null;
}

function pickNode(run) {
  const opts = availableNodes(run);
  const rank = (n) => {
    const low = run.hp < maxHp(run) * 0.55;
    if (n.type === 'rest') return low ? 10 : 2;
    if (n.type === 'shop') return run.gold >= 80 ? 6 : 1;
    if (n.type === 'elite') return low ? -5 : 5;
    if (n.type === 'treasure') return 7;
    if (n.type === 'event') return low ? 0 : 3;
    return 4;
  };
  return [...opts].sort((a, b) => rank(b) - rank(a))[0];
}

function hearthMeta() {
  const m = createMeta();
  if (HEARTH === 'none') return m;
  m.embers = 100000;
  const core = ['yardHp', 'yardStamina', 'yardGuard', 'slots', 'restHeal', 'extraOption'];
  for (const u of UPGRADES) if (HEARTH === 'max' || core.includes(u.id)) while (buyUpgrade(m, u.id));
  m.embers = 0;
  return m;
}

const pct = (a, b) => (b ? `${Math.round((100 * a) / b)}%` : 'n/a');
// Quick mode: node tests/tools/simulate.js 30 --enemy=troll   plays N fresh fights with the starting kit against one enemy.
const ONLY = flag('enemy', '');
if (ONLY) {
  const st = { perEnemy: {} };
  const use = {};
  for (let i = 0; i < N; i++) {
    const run = createRun(`${SEED}:${i}`, hearthMeta());
    run.current = { type: 'fight', id: 'x', stage: 'battle', data: { enemy: ONLY } };
    fightOne(run, st, use);
  }
  const r = st.perEnemy[ONLY];
  console.log(`${ONLY}: ${r.fights} fights, win ${pct(r.wins, r.fights)}, average HP lost ${(r.hpLost / r.fights).toFixed(1)}`);
  process.exit(0);
}

const stats = { perEnemy: {}, actReached: [0, 0, 0], actCleared: [0, 0, 0], wins: 0, embers: [], floors: [] };
const usage = {};
for (let i = 0; i < N; i++) {
  const meta = hearthMeta();
  const run = createRun(`${SEED}:${i}`, meta);
  if (run.current && run.current.data.charms) { claim(run, 'charm', run.current.data.charms[0]); run.current = null; }
  let guard = 0;
  while (!run.over && guard++ < 120) {
    stats.actReached[run.act - 1] = Math.max(stats.actReached[run.act - 1], 0);
    const act = run.act;
    visit(run, pickNode(run), stats, usage);
    if (run.act > act) stats.actCleared[act - 1] += 1;
  }
  for (let a = 0; a < 3; a++) if (run.act - 1 >= a || run.stats.floors > a * 8) stats.actReached[a] += 1;
  if (run.over && run.over.won) { stats.wins += 1; stats.actCleared[2] += 1; }
  bankRun(meta, run);
  stats.embers.push(meta.embers);
  stats.floors.push(run.stats.floors);
}

console.log(`Runs: ${N}   Hearth: ${HEARTH}`);
for (let a = 0; a < 3; a++) console.log(`Act ${a + 1} (${ACTS[a].name}): reached ${stats.actReached[a]}, cleared ${stats.actCleared[a]}  -> win rate when reached ${pct(stats.actCleared[a], stats.actReached[a])}, of all runs ${pct(stats.actCleared[a], N)}`);
console.log(`Run victories: ${stats.wins}/${N} (${pct(stats.wins, N)})`);
const avg = (xs) => (xs.reduce((a, b) => a + b, 0) / (xs.length || 1)).toFixed(1);
console.log(`Embers per run (average): ${avg(stats.embers)}   floors reached (average): ${avg(stats.floors)}`);
console.log('\nPer enemy: fights, win%, average HP lost per fight');
for (const [id, r] of Object.entries(stats.perEnemy).sort((a, b) => (ENEMIES[a[0]].act - ENEMIES[b[0]].act))) console.log(`  ${id.padEnd(11)} act ${ENEMIES[id].act} ${ENEMIES[id].tier.padEnd(6)} ${String(r.fights).padStart(4)} fights  win ${pct(r.wins, r.fights).padStart(4)}  HP lost ${(r.hpLost / r.fights).toFixed(1)}`);
const u = Object.entries(usage).sort((a, b) => b[1] - a[1]);
console.log('\nMost picked: ' + u.slice(0, 6).map(([k, v]) => `${k} ${v}`).join(', '));
console.log('Least picked: ' + u.slice(-6).map(([k, v]) => `${k} ${v}`).join(', '));
void CHARMS;
