// Records a scripted battle as a replay file for the regression suite.
// Usage: node tests/tools/makeReplay.js <name> <player class> <enemy> [seed]
// The script plays a simple deterministic policy (first legal attack from a fixed list). Bug replays copied from the game
// (Settings > Copy debug replay) can be decoded and saved here the same way.
import { writeFileSync } from 'node:fs';
import { startBattle, takeTurn } from '../../src/core/turn.js';
import { makeReplay, replayToText } from '../../src/core/replay.js';
import { getMoveDef } from '../../src/core/moves.js';
import { STARTER_DECKS } from '../../src/data/cards.js';
import { ASCENDANT_START_LOADOUT } from '../../src/data/moves.ascendant.js';
import { CONTESTANT_START_LOADOUT } from '../../src/data/moves.contestant.js';
import { FIGHTER_START_LOADOUT } from '../../src/data/moves.fighter.js';

const [, , name, cls = 'fighter', enemy = 'goblin', seed = 'replay-1'] = process.argv;
const kits = { fighter: FIGHTER_START_LOADOUT, ascendant: ASCENDANT_START_LOADOUT, contestant: CONTESTANT_START_LOADOUT, duelist: ['deckSlap', 'command', 'scarab'] };
const player = { defId: cls, loadout: kits[cls] };
if (cls === 'duelist') player.deck = STARTER_DECKS.aggressive.cards;
const s = startBattle({ seed, player, enemy: { defId: enemy } });
let turns = 0;
while (!s.result && turns < 120) {
  turns += 1;
  const pool = [...(s.fighters[0].classData.hand || []).map((c) => `card:${c}`), ...kits[cls], 'step', 'guard', 'hold'];
  let done = false;
  for (let k = 0; k < pool.length && !done; k++) {
    const id = pool[(turns * 7 + k * 3) % pool.length];
    const def = getMoveDef(s.fighters[0], id);
    const params = {};
    for (const p of (def && def.params) || []) params[p.key] = p.options[(turns + k) % p.options.length];
    done = takeTurn(s, id, params).ok;
  }
}
writeFileSync(new URL(`../replays/${name}.json`, import.meta.url), replayToText(makeReplay(s)) + '\n');
console.log(name, 'turns', turns, 'result', JSON.stringify(s.result));
