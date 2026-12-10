// @ts-check
// The battle screen (spec 5.4-5.6): HUD, arena canvas, timeline strip, intent panel, move bar with params, summary line,
// commit, and the resolve animation. M2 plays against the training dummy; M3 adds real enemies and end screens.
import { createBattle as newBattle } from '../core/battleState.js';
import { commitChoice, runUntilHalt, planIntents, snapshotState } from '../core/sim.js';
import { preview } from '../core/preview.js';
import { chooseIntent } from '../core/ai.js';
import { describeIntent } from '../core/intent.js';
import { summarize } from '../core/summary.js';
import { getMoveDef, defaultParams } from '../core/moves.js';
import { ENEMIES } from '../data/enemies.act1.js';
import { ArenaView } from '../render/arenaView.js';
import { poseFor } from '../render/poses.js';
import { lerpPose, ease } from '../render/skeleton.js';
import { ageFloaters, calloutFor } from '../render/fx.js';
import { buildTimeline } from './timeline.js';

const AI = { ai: chooseIntent };
const CORE = ['hold', 'step', 'guard'];
const TICKS_PER_SEC = 8;

/** @param {number|null} adv */
const advText = (adv) => (adv === null ? '?' : adv > 0 ? `+${adv}` : adv < 0 ? `−${-adv}` : '±0');

/** @type {import('./router.js').ScreenFactory} */
export function createBattleScreen(router) {
  const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('arena'));
  const view = new ArenaView(canvas);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let state = fresh();
  function fresh() {
    const s = newBattle({ seed: 'training', player: { defId: 'fighter' }, enemy: { defId: 'dummy' } });
    planIntents(s, 'live', AI);
    return s;
  }

  /** @type {string|null} */ let selected = null;
  /** @type {string|null} */ let hovered = null;
  /** @type {Record<string, Record<string, any>>} */ const paramVals = {};
  /** @type {any} */ let pv = null;
  let scrub = 0;
  /** @type {any} */ let anim = null;
  /** @type {import('../render/fx.js').Floater[]} */ let floaters = [];
  /** @type {{power:number, age:number, life:number}|null} */ let shake = null;
  let paused = false;
  let fast = false;
  let tl = buildTimeline({ frames: [] }, ['You', ''], () => {});

  const el = document.createElement('div');
  el.className = 'battle';
  el.innerHTML = `
    <div class="hud hud-left window"><div class="hud-name">You</div>
      <div class="bar"><span class="bar-label">HP</span><div class="bar-track"><div class="bar-fill hp" id="p-hp"></div></div><span class="bar-num" id="p-hp-n"></span></div>
      <div class="bar"><span class="bar-label">STA</span><div class="pips" id="p-sta"></div></div>
      <div class="bar"><span class="bar-label">GRD</span><div class="pips guard" id="p-grd"></div></div></div>
    <div class="hud hud-mid window" id="turn"></div>
    <div class="hud hud-right window"><div class="hud-name" id="e-name"></div>
      <div class="bar"><span class="bar-label">HP</span><div class="bar-track"><div class="bar-fill hp enemy" id="e-hp"></div></div><span class="bar-num" id="e-hp-n"></span></div></div>
    <div class="tl-wrap window" id="tl-wrap"></div>
    <div class="panel intent window" id="intent"></div>
    <div class="panel moves window">
      <div class="movebar" id="movebar"></div>
      <div class="params" id="params"></div>
      <div class="chips" id="chips"></div>
      <div class="summary" id="summary"></div>
      <button class="btn commit" id="commit" type="button">COMMIT &#9166;</button>
    </div>
    <div class="overlay hidden window" id="overlay"></div>`;
  /** @param {string} id */
  const $ = (id) => /** @type {HTMLElement} */ (el.querySelector('#' + id));

  const player = () => state.fighters[0];
  const enemy = () => state.fighters[1];
  const enemyName = () => ENEMIES[enemy().defId].name;
  const moveIds = () => [...CORE, ...player().loadout.slice(0, 6)];
  const activeMove = () => hovered || selected;
  const busy = () => anim !== null || state.result !== null || paused;

  /** @param {string} id */
  function paramsFor(id) {
    const def = /** @type {any} */ (getMoveDef(player(), id));
    return { ...defaultParams(def), ...(paramVals[id] || {}) };
  }

  /** @param {string} id */
  function legal(id) {
    const def = /** @type {any} */ (getMoveDef(player(), id));
    if (!def) return { ok: false, reason: 'unknown' };
    if (def.cost > player().stamina) return { ok: false, reason: `needs ${def.cost} stamina` };
    if (def.tags.includes('noRepeat') && player().lastMoveId === id) return { ok: false, reason: "can't repeat" };
    return { ok: true, reason: '' };
  }

  function refreshPreview() {
    const id = activeMove();
    pv = null;
    if (id && !anim && !state.result) {
      const r = preview(state, { moveId: id, params: paramsFor(id) });
      if (r.ok) { pv = r; scrub = r.frames.length - 1; }
    }
    renderTimeline();
    renderSummary();
    renderChips();
  }

  function renderTimeline() {
    const wrap = $('tl-wrap');
    tl = buildTimeline(pv ? pv : { frames: [] }, ['You', enemyName()], (i) => { scrub = i; tl.mark(i); });
    wrap.replaceChildren(tl.el);
    if (pv) tl.mark(scrub);
  }

  function renderSummary() {
    const box = $('summary');
    if (state.result) box.textContent = '';
    else if (pv) box.textContent = summarize(state, pv);
    else box.textContent = 'Hover a move to preview it. Pick one and commit.';
  }

  function renderChips() {
    const box = $('chips');
    if (!pv) { box.replaceChildren(); return; }
    const out = [];
    const names = ['Your', enemyName()];
    const add = (/** @type {string} */ who, /** @type {string} */ label, /** @type {number} */ a, /** @type {number} */ b) => { if (a !== b) out.push(`<span class="chip ${b < a ? 'neg' : 'pos'}">${who} ${label} ${a}→${b}</span>`); };
    for (let i = 0; i < 2; i++) {
      add(names[i], 'HP', pv.before[i].hp, pv.after[i].hp);
      if (i === 0) add(names[i], 'Stamina', pv.before[i].stamina, pv.after[i].stamina);
      add(names[i], 'Guard', pv.before[i].guard, pv.after[i].guard);
    }
    if (pv.advantage !== null && pv.advantage !== undefined) out.push(`<span class="chip adv">Adv ${advText(pv.advantage)}</span>`);
    box.innerHTML = out.join('');
  }

  function renderMoveBar() {
    const bar = $('movebar');
    bar.replaceChildren();
    moveIds().forEach((id, i) => {
      const def = /** @type {any} */ (getMoveDef(player(), id));
      const lg = legal(id);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `move${selected === id ? ' sel' : ''}${lg.ok ? '' : ' off'}${i < 3 ? ' core' : ''}`;
      b.title = lg.ok ? def.text : `${def.name}: ${lg.reason}`;
      b.innerHTML = `<span class="key">${i + 1}</span><span class="mname">${def.name}</span><span class="pips mini">${'<i></i>'.repeat(def.cost)}</span>`;
      b.addEventListener('mouseenter', () => { hovered = id; refreshPreview(); });
      b.addEventListener('mouseleave', () => { if (hovered === id) { hovered = null; refreshPreview(); } });
      b.addEventListener('click', () => select(id));
      bar.appendChild(b);
    });
    renderParams();
  }

  function renderParams() {
    const box = $('params');
    box.replaceChildren();
    const id = activeMove() || selected;
    if (!id) { box.innerHTML = '<span class="hint">Q/E and A/D change options</span>'; return; }
    const def = /** @type {any} */ (getMoveDef(player(), id));
    const vals = paramsFor(id);
    (def.params || []).forEach((/** @type {any} */ prm, /** @type {number} */ pi) => {
      const wrap = document.createElement('span');
      wrap.className = 'param';
      const label = { dir: 'Direction', duration: 'Ticks', stance: 'Stance', cells: 'Cells' }[/** @type {'dir'} */ (prm.key)] || prm.key;
      wrap.innerHTML = `<button type="button" class="pbtn">&#9664;</button><span class="pval">${label}: ${vals[prm.key]}</span><button type="button" class="pbtn">&#9654;</button>`;
      const [l, , r] = /** @type {HTMLElement[]} */ ([...wrap.children]);
      l.addEventListener('click', () => cycle(id, pi, -1));
      r.addEventListener('click', () => cycle(id, pi, 1));
      box.appendChild(wrap);
    });
  }

  /** @param {string} id @param {number} pi @param {number} dir */
  function cycle(id, pi, dir) {
    const def = /** @type {any} */ (getMoveDef(player(), id));
    const prm = def.params && def.params[pi];
    if (!prm) return;
    const vals = paramsFor(id);
    const i = prm.options.indexOf(vals[prm.key]);
    paramVals[id] = { ...vals, [prm.key]: prm.options[(i + dir + prm.options.length) % prm.options.length] };
    renderParams();
    refreshPreview();
  }

  /** @param {string} id */
  function select(id) {
    if (busy()) return;
    selected = id;
    renderMoveBar();
    refreshPreview();
    refreshControls();
  }

  function renderIntent() {
    const it = describeIntent(state);
    const box = $('intent');
    if (state.result) { box.innerHTML = ''; return; }
    if (it.status === 'none') { box.innerHTML = `<div class="i-title">${enemyName()}</div><div class="i-line">Waiting for its next move.</div>`; return; }
    const h = it.hit;
    const heightName = h ? { mid: 'Mid ◆', low: 'Low ▼', overhead: 'Overhead ▲', grab: 'Grab (G)' }[h.height] : '';
    const lines = [];
    if (h) lines.push(`${h.damage} damage, ${heightName}`);
    if (it.activeFromTick) lines.push(`Active on tick ${it.activeFromTick}${it.activeTicks.length > 1 ? ` (${it.activeTicks.length} hits)` : ''}`);
    else if (it.status === 'acting') lines.push(`Recovering: actionable in ${it.recoverTicks} tick${it.recoverTicks === 1 ? '' : 's'}`);
    else lines.push('Does not attack');
    for (const n of it.notes) lines.push(n);
    box.innerHTML = `<div class="i-label">${enemyName()} ${it.status === 'acting' ? 'is doing' : 'intends'}</div><div class="i-title">${it.name}</div>${lines.map((l) => `<div class="i-line">${l}</div>`).join('')}`;
  }

  /** @param {any} snap the snapshot-like object being shown */
  function renderHud(snap) {
    const p = snap.fighters[0], e = snap.fighters[1];
    $('p-hp').style.width = `${Math.max(0, (p.hp / player().maxHp) * 100)}%`;
    $('p-hp-n').textContent = `${Math.max(0, p.hp)}/${player().maxHp}`;
    $('e-hp').style.width = `${Math.max(0, (e.hp / enemy().maxHp) * 100)}%`;
    $('e-hp-n').textContent = `${Math.max(0, e.hp)}/${enemy().maxHp}`;
    $('e-name').textContent = enemyName();
    $('p-sta').innerHTML = Array.from({ length: player().maxStamina }, (_, i) => `<i class="${i < p.stamina ? 'on' : ''}"></i>`).join('');
    $('p-grd').innerHTML = Array.from({ length: player().maxGuard }, (_, i) => `<i class="${i < p.guard ? 'on' : ''}"></i>`).join('');
    $('turn').textContent = `Turn ${state.turn + 1}`;
  }

  /** The commit button and the move bar reflect whether input is allowed. */
  function refreshControls() {
    const id = selected;
    ($('commit')).toggleAttribute('disabled', busy() || !id || !legal(id).ok);
  }

  function commit() {
    const id = selected;
    if (busy() || !id || !legal(id).ok) return;
    const startSnap = snapshotState(state);
    const r = commitChoice(state, 'player', id, paramsFor(id));
    if (!r.ok) return;
    const run = runUntilHalt(state, 'live', AI);
    pv = null; hovered = null;
    anim = { frames: [startSnap, ...run.frames], i: 0, u: 0, hold: 0, started: false, run };
    renderTimeline();
    $('summary').textContent = '';
    $('chips').replaceChildren();
    refreshControls();
  }

  function finishAnim() {
    const run = anim.run;
    anim = null;
    floaters = [];
    renderMoveBar();
    renderIntent();
    const summ = summarize(state, run);
    $('summary').textContent = summ;
    if (state.result) showResult();
    refreshControls();
  }

  function showResult() {
    const box = $('overlay');
    const won = state.result && state.result.winner === 'player';
    box.classList.remove('hidden');
    box.innerHTML = `<div class="o-title">${won ? 'VICTORY' : 'DEFEAT'}</div><div class="o-text">${won ? `${enemyName()} is down.` : 'You were knocked out.'}</div>
      <button class="btn" id="again" type="button">Fight again</button><button class="btn" id="quit" type="button">Back to title</button>`;
    $('again').addEventListener('click', reset);
    $('quit').addEventListener('click', () => router.show('title'));
  }

  function reset() {
    state = fresh(); selected = null; hovered = null; pv = null; anim = null; floaters = [];
    $('overlay').classList.add('hidden');
    renderMoveBar(); renderIntent(); renderTimeline(); renderSummary(); renderChips(); refreshControls();
  }

  function togglePause() {
    paused = !paused;
    const box = $('overlay');
    if (paused) {
      box.classList.remove('hidden');
      box.innerHTML = `<div class="o-title">PAUSED</div><button class="btn" id="resume" type="button">Resume</button><button class="btn" id="quit" type="button">Back to title</button>`;
      $('resume').addEventListener('click', togglePause);
      $('quit').addEventListener('click', () => router.show('title'));
    } else if (!state.result) box.classList.add('hidden');
    refreshControls();
  }

  // ---- drawing -------------------------------------------------------------------------------------------------
  /** @param {any} f a snapshot fighter @param {number} t */
  const figureOf = (f, t) => ({ defId: f.defId, pos: f.pos, facing: f.facing, pose: poseFor(f, t) });

  /** @param {any} a @param {any} b @param {number} u @param {number} t */
  function lerpFigure(a, b, u, t) {
    const k = ease(u);
    return {
      defId: b.defId, pos: a.pos + (b.pos - a.pos) * k, facing: b.facing,
      pose: lerpPose(poseFor(a, t), poseFor(b, t), k),
    };
  }

  /** @type {any} */ let lastSnap = null;
  let lastTime = 0;
  let raf = 0;
  /** @param {number} now */
  function frame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000 || 0);
    lastTime = now;
    const t = now / 1000;
    floaters = ageFloaters(floaters, dt);
    if (shake) { shake.age += dt; if (shake.age >= shake.life) shake = null; }
    let figures, snapForHud;
    if (anim) {
      const rate = fast ? 24 : TICKS_PER_SEC;
      if (anim.hold > 0) anim.hold -= dt;
      else anim.u += dt * rate;
      if (anim.i === 0 && !anim.started) anim.started = true;
      while (anim.u >= 1 && anim.i < anim.frames.length - 1) {
        anim.u -= 1;
        anim.i += 1;
        const fr = anim.frames[anim.i];
        if (anim.i < anim.frames.length - 1) {
          // events fire as a frame is reached
        }
        for (const e of fr.events) {
          const c = calloutFor(e);
          const target = e.defender || e.attacker;
          if (c && target) {
            const cell = fr.fighters[target === 'player' ? 0 : 1].pos;
            const hp = view.headPoint(cell);
            floaters.push({ text: c.text, x: hp.x, y: hp.y - 6, age: 0, life: 0.9, color: c.color, big: c.big });
          }
          if (e.type === 'hit' && !reduceMotion) {
            shake = { power: Math.min(6, 2 + Math.floor((e.damage || 0) / 2)), age: 0, life: 0.25 };
            anim.hold = 0.12; // hit-stop
          }
        }
      }
      if (anim.i >= anim.frames.length - 1) { finishAnim(); }
    }
    if (anim) {
      const a = anim.frames[anim.i], b = anim.frames[Math.min(anim.i + 1, anim.frames.length - 1)];
      figures = [lerpFigure(a.fighters[0], b.fighters[0], Math.min(1, anim.u), t), lerpFigure(a.fighters[1], b.fighters[1], Math.min(1, anim.u), t)];
      snapForHud = b;
    } else {
      const s = snapshotState(state);
      lastSnap = s;
      figures = s.fighters.map((f) => figureOf(f, t));
      snapForHud = s;
    }
    renderHud(snapForHud);
    /** @type {any[]} */
    let ghosts = [];
    if (!anim && pv && pv.frames.length) {
      const fr = pv.frames[Math.min(scrub, pv.frames.length - 1)];
      ghosts = [{ figure: figureOf(fr.fighters[0], t), who: 'player' }, { figure: figureOf(fr.fighters[1], t), who: 'enemy' }];
    }
    const intent = anim || state.result ? [] : describeIntent(state).cells;
    view.draw({ figures, ghosts, dangerCells: intent, floaters, shake: shake || undefined, time: t });
    raf = requestAnimationFrame(frame);
  }

  // ---- input ---------------------------------------------------------------------------------------------------
  /** @param {KeyboardEvent} e */
  function onKey(e) {
    if (e.repeat && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const k = e.key;
    if (k === 'Escape') { if (!anim && !state.result && !paused && selected) { selected = null; renderMoveBar(); refreshPreview(); refreshControls(); } else if (!state.result) togglePause(); return; }
    if (paused || state.result) return;
    if (k === 'f' || k === 'F') { fast = !fast; return; }
    if (anim) return;
    if (/^[1-9]$/.test(k)) { const id = moveIds()[Number(k) - 1]; if (id) select(id); return; }
    const id = selected;
    if ((k === 'q' || k === 'Q') && id) cycle(id, 0, -1);
    else if ((k === 'e' || k === 'E') && id) cycle(id, 0, 1);
    else if ((k === 'a' || k === 'A') && id) cycle(id, 1, -1);
    else if ((k === 'd' || k === 'D') && id) cycle(id, 1, 1);
    else if (k === 'ArrowLeft' && pv) { scrub = Math.max(0, scrub - 1); tl.mark(scrub); e.preventDefault(); }
    else if (k === 'ArrowRight' && pv) { scrub = Math.min(pv.frames.length - 1, scrub + 1); tl.mark(scrub); e.preventDefault(); }
    else if (k === ' ' || k === 'Enter') { commit(); e.preventDefault(); }
  }
  window.addEventListener('keydown', onKey);
  $('commit').addEventListener('click', commit);

  renderMoveBar(); renderIntent(); renderTimeline(); renderSummary(); refreshControls();
  raf = requestAnimationFrame(frame);
  return {
    el,
    destroy() { cancelAnimationFrame(raf); window.removeEventListener('keydown', onKey); void lastSnap; },
  };
}
