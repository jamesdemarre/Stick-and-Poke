// @ts-check
// The replay viewer and the saved-replays list (spec 18.3). The viewer replays the fight from its setup and choices, with
// play/pause, step one turn, step one tick, speed 0.5x-4x, and at each decision the enemy's intent and the move chosen.
import { app } from './app.js';
import { playReplay, replayToText, parseReplay } from '../core/replay.js';
import { snapshotState } from '../core/sim.js';
import { describeIntent } from '../core/intent.js';
import { getMoveDef } from '../core/moves.js';
import { ENEMIES } from '../data/enemies.act1.js';
import { ArenaView } from '../render/arenaView.js';
import { poseFor } from '../render/poses.js';
import { LOGICAL_W, LOGICAL_H } from '../render/canvas.js';
import { encodeText, decodeText } from '../platform/codec.js';

const esc = (/** @type {string} */ s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] || c));

/** @type {import('./router.js').ScreenFactory} */
export function createReplayViewer(router, params) {
  const replay = params && params.replay;
  const el = document.createElement('div');
  el.className = 'replay-screen';
  if (!replay) { el.innerHTML = '<div class="panel-box window"><h2>No replay</h2><button class="btn" data-act="back" type="button">Back</button></div>'; el.addEventListener('click', () => router.show('hearth')); return { el }; }
  const res = playReplay(replay);
  // Build one flat list of frames; remember where each turn starts so "step a turn" can jump.
  /** @type {{snap: any, turn: number}[]} */
  const frames = [{ snap: snapshotState(res.turns.length ? res.turns[0].before : res.state), turn: 0 }];
  /** @type {number[]} */ const turnStart = [0];
  res.turns.forEach((t, i) => { turnStart.push(frames.length); for (const f of t.run.frames) frames.push({ snap: f, turn: i + 1 }); });
  const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('arena'));
  const stageId = (replay.setup.stage && replay.setup.stage.id) || 'act1';
  const view = new ArenaView(canvas, 12, stageId);
  let i = 0, playing = false, speed = 1, acc = 0, last = 0, raf = 0, t = 0;
  const warn = !res.versionMatch ? 'This replay was made with a different version and may not play back correctly.' : !res.hashMatch ? 'This replay did not reproduce exactly (it may have been made with a different version).' : '';
  el.innerHTML = `<div class="hud hud-left window"><div class="hud-name">Replay</div><div id="rp-info"></div></div>
    <div class="rp-panel window" id="rp-panel">
      <div class="i-warn" ${warn ? '' : 'hidden'}>${esc(warn)}</div>
      <div id="rp-turn" class="i-line"></div>
      <div class="alt-row"><button class="btn small" data-a="play" type="button">Play</button><button class="btn small" data-a="tick-" type="button">&laquo; Tick</button><button class="btn small" data-a="tick+" type="button">Tick &raquo;</button><button class="btn small" data-a="turn-" type="button">&laquo; Turn</button><button class="btn small" data-a="turn+" type="button">Turn &raquo;</button>
      <button class="btn small" data-a="speed" type="button">1x</button><button class="btn small" data-a="back" type="button">Back</button></div></div>`;
  /** @param {string} q */ const $ = (q) => /** @type {HTMLElement} */ (el.querySelector(q));
  const figure = (/** @type {any} */ f) => ({ defId: f.defId, pos: f.pos, facing: f.facing, pose: poseFor(f, t), ki: f.ki, form: f.form, hype: f.hype });
  function turnText() {
    const n = frames[i].turn;
    const nextTurn = res.turns[Math.min(n, res.turns.length - 1)];
    if (!nextTurn) return 'The fight ends here.';
    const before = nextTurn.before;
    const it = describeIntent(before);
    const def = /** @type {any} */ (getMoveDef(before.fighters[0], nextTurn.choice.moveId));
    return `Turn ${nextTurn === res.turns[n] ? n + 1 : n}: you chose ${def ? def.name : nextTurn.choice.moveId}${nextTurn.choice.params && Object.keys(nextTurn.choice.params).length ? ` (${Object.entries(nextTurn.choice.params).map(([k, v]) => `${k} ${v}`).join(', ')})` : ''}. ${ENEMIES[before.fighters[1].defId] ? ENEMIES[before.fighters[1].defId].name : 'The foe'} intended ${it.name || 'nothing'}.`;
  }
  function draw() {
    const snap = frames[i].snap;
    const figs = snap.fighters.map(figure);
    const ghosts = [];
    // At a decision point show the ghost of the move that is about to be played.
    const startsTurn = turnStart.includes(i) && i < frames.length - 1;
    if (startsTurn) {
      const tn = turnStart.indexOf(i);
      const turn = res.turns[tn];
      if (turn) { const lastF = turn.run.frames[Math.min(turn.run.frames.length - 1, 3)]; if (lastF) ghosts.push({ figure: figure(lastF.fighters[0]), who: /** @type {'player'} */ ('player') }); }
    }
    view.draw({ figures: figs, ghosts, hazards: (snap.hazards || []).flatMap((/** @type {any} */ h) => h.cells.map((/** @type {number} */ c) => ({ cell: c, kind: h.kind, in: h.activeOnTick - snap.tick }))), entities: snap.entities || [], projectiles: snap.projectiles || [], time: t });
    $('#rp-info').textContent = `Tick ${snap.tick} | You ${snap.fighters[0].hp} HP | Foe ${snap.fighters[1].hp} HP`;
    $('#rp-turn').textContent = turnText();
    $('[data-a=play]').textContent = playing ? 'Pause' : 'Play';
  }
  function frame(/** @type {number} */ ms) {
    t = ms / 1000;
    if (playing) { acc += (ms - last) * speed; while (acc >= 125 && i < frames.length - 1) { acc -= 125; i += 1; } if (i >= frames.length - 1) playing = false; }
    last = ms;
    draw();
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  el.addEventListener('click', (e) => {
    const a = /** @type {HTMLElement} */ (e.target).closest('[data-a]');
    if (!a) return;
    const act = /** @type {HTMLElement} */ (a).dataset.a;
    if (act === 'play') { playing = !playing; if (i >= frames.length - 1) i = 0; }
    else if (act === 'tick+') { playing = false; i = Math.min(frames.length - 1, i + 1); }
    else if (act === 'tick-') { playing = false; i = Math.max(0, i - 1); }
    else if (act === 'turn+') { playing = false; i = turnStart.find((s) => s > i) ?? frames.length - 1; }
    else if (act === 'turn-') { playing = false; i = [...turnStart].reverse().find((s) => s < i) ?? 0; }
    else if (act === 'speed') { speed = speed >= 4 ? 0.5 : speed * 2; /** @type {HTMLElement} */ (a).textContent = `${speed}x`; }
    else if (act === 'back') { cancelAnimationFrame(raf); router.show(params.back || 'hearth'); }
  });
  return { el, destroy() { cancelAnimationFrame(raf); } };
}

/** The saved replays: the last 20 fights plus any starred; watch, star, copy a share link, or paste a code. @type {import('./router.js').ScreenFactory} */
export function createReplayList(router) {
  const el = document.createElement('div');
  el.className = 'run-screen node-screen';
  let msg = '';
  const list = () => app.save.replays || [];
  function draw() {
    el.innerHTML = `<div class="panel-box window"><h2>Replays</h2>${msg ? `<p>${esc(msg)}</p>` : ''}
      <div class="scroll">${list().length ? list().map((e, i) => `<div class="row"><div><b>${esc(e.label)}</b>${e.kept ? ' <span class="tier">kept</span>' : ''}</div><span><button class="btn small" data-w="${i}" type="button">Watch</button><button class="btn small" data-k="${i}" type="button">${e.kept ? 'Unkeep' : 'Keep'}</button><button class="btn small" data-c="${i}" type="button">Copy link</button></span></div>`).join('') : '<p>No replays yet. Finish a fight and it is saved here.</p>'}</div>
      <h3>Open a share code</h3><div class="alt-row"><input id="rp-code" placeholder="paste a replay code or link" style="flex:1"><button class="btn small" data-a="open" type="button">Open</button></div>
      <button class="btn" data-a="back" type="button">Back</button></div>`;
  }
  draw();
  el.addEventListener('click', async (e) => {
    const t = /** @type {HTMLElement} */ (e.target).closest('button');
    if (!t) return;
    const d = t.dataset;
    if (d.w !== undefined) { router.show('replay', { replay: list()[Number(d.w)].replay, back: 'replays' }); return; }
    if (d.k !== undefined) { const en = list()[Number(d.k)]; en.kept = !en.kept; app.persist(); }
    else if (d.c !== undefined) {
      const code = await encodeText(replayToText(list()[Number(d.c)].replay));
      try { await navigator.clipboard.writeText(`${location.origin}${location.pathname}#replay=${code}`); msg = 'Link copied.'; } catch { msg = `Code: ${code.slice(0, 40)}...`; }
    } else if (d.a === 'open') {
      const raw = /** @type {HTMLInputElement} */ (el.querySelector('#rp-code')).value.trim();
      const code = raw.includes('#replay=') ? raw.split('#replay=')[1] : raw;
      try { const p = parseReplay(await decodeText(code)); if (p.ok) { router.show('replay', { replay: p.replay, back: 'replays' }); return; } msg = 'That is not a replay.'; } catch { msg = 'That code could not be read.'; }
    } else if (d.a === 'back') { router.show('hearth'); return; }
    draw();
  });
  return { el };
}
