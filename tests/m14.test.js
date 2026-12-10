import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { startBattle, takeTurn } from '../src/core/turn.js';
import { makeReplay, playReplay, replayToText, parseReplay, ENGINE_VERSION, pushReplay } from '../src/core/replay.js';
import { hashState } from '../src/core/hash.js';
import { encodeText, decodeText, toBase64Url, fromBase64Url } from '../src/platform/codec.js';
import { newSave, serialize, deserialize } from '../src/core/save.js';

const play = () => {
  const s = startBattle({ seed: 'rp1', player: { defId: 'fighter' }, enemy: { defId: 'goblin' } });
  for (const [m, p] of [['jab', {}], ['guard', { stance: 'stand', duration: 2 }], ['poke', {}], ['step', { dir: 'fwd' }], ['hold', { duration: 2 }], ['skullTap', {}]]) { if (s.result) break; takeTurn(s, m, p); }
  return s;
};

test('a replay reproduces the fight exactly: same final hash, same result', () => {
  const s = play();
  const rp = makeReplay(s);
  assert.equal(rp.engineVersion, ENGINE_VERSION);
  assert.equal(rp.kind, 'battle');
  assert.equal(rp.finalHash, hashState(s));
  const r = playReplay(rp);
  assert.equal(r.ok, true);
  assert.equal(hashState(r.state), rp.finalHash);
  assert.equal(r.turns.length, rp.choiceLog.length);
});

test('canonical text is stable and parses back; bad text is refused', () => {
  const rp = makeReplay(play());
  const text = replayToText(rp);
  assert.equal(replayToText(JSON.parse(text)), text);
  assert.equal(parseReplay(text).ok, true);
  assert.equal(parseReplay('{"v":9}').ok, false);
  assert.equal(parseReplay('nonsense').ok, false);
});

test('share codes: our deflate-raw base64url codec round-trips and matches Node zlib', async () => {
  const text = replayToText(makeReplay(play()));
  const code = await encodeText(text);
  assert.match(code, /^[A-Za-z0-9_-]+$/);
  assert.equal(await decodeText(code), text);
  assert.equal(inflateRawSync(Buffer.from(fromBase64Url(code))).toString(), text, 'Node zlib reads our code');
  assert.equal(await decodeText(toBase64Url(deflateRawSync(Buffer.from(text)))), text, 'we read a Node zlib code');
  assert.ok(code.length < text.length, 'compressed');
});

test('a different engine version or a changed hash is reported, and playback still runs', () => {
  const rp = makeReplay(play());
  const old = { ...rp, engineVersion: ENGINE_VERSION - 1 };
  const a = playReplay(old);
  assert.equal(a.versionMatch, false); assert.equal(a.ok, false); assert.ok(a.state.tick > 0);
  const b = playReplay({ ...rp, finalHash: '00000000' });
  assert.equal(b.hashMatch, false);
});

test('replays work for every class (the setup carries decks, forms, sponsor deals)', () => {
  for (const [cls, extra] of [['ascendant', {}], ['contestant', { sponsor: { quality: 1, fourth: true } }], ['duelist', {}]]) {
    const s = startBattle({ seed: `c-${cls}`, player: { defId: cls, ...extra }, enemy: { defId: 'troll' } });
    for (let i = 0; i < 6 && !s.result; i++) takeTurn(s, i % 2 ? 'hold' : 'step', i % 2 ? { duration: 2 } : { dir: 'fwd' });
    const rp = makeReplay(s);
    assert.equal(playReplay(rp).ok, true, cls);
  }
});

test('the last 20 automatic replays are kept plus every starred one', () => {
  let list = [];
  const rp = makeReplay(play());
  list = pushReplay(list, { replay: rp, kept: true, label: 'star' });
  for (let i = 0; i < 30; i++) list = pushReplay(list, { replay: rp, kept: false, label: `r${i}` });
  assert.equal(list.length, 21);
  assert.equal(list.filter((e) => e.kept).length, 1);
  assert.equal(list[0].label, 'r29');
});

test('saves carry the replay list and old saves load with an empty one', () => {
  const s = newSave();
  assert.deepEqual(s.replays, []);
  const old = JSON.parse(serialize(s)); delete old.replays;
  const r = deserialize(JSON.stringify(old));
  assert.equal(r.ok, true);
  assert.deepEqual(r.save.replays, []);
});

test('regression suite: every replay in tests/replays still reproduces its stored finalHash', () => {
  const dir = new URL('./replays/', import.meta.url);
  const files = readdirSync(dir).filter((f) => f.endsWith('.json'));
  assert.ok(files.length >= 4);
  for (const f of files) {
    const p = parseReplay(readFileSync(new URL(f, dir), 'utf8'));
    assert.equal(p.ok, true, f);
    const r = playReplay(p.replay);
    assert.equal(r.versionMatch, true, `${f}: engineVersion differs: bump it and regenerate with tests/tools/makeReplay.js only if the change is intended`);
    assert.equal(r.hashMatch, true, `${f}: the simulation no longer reproduces this replay`);
  }
});
