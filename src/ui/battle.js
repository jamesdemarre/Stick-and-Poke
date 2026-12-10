// @ts-check
// The battle screen (spec 5.4-5.6): HUD, arena canvas, timeline strip, intent panel, move bar with params, summary line,
// commit, and the resolve animation. M2 plays against the training dummy; M3 adds real enemies and end screens.
import { app, reduceMotion as reduceMotionSetting } from './app.js';
import { commitChoice, runUntilHalt, snapshotState, isActionable } from '../core/sim.js';
import { startBattle, AI_OPTS } from '../core/turn.js';
import { scriptAi, startPuzzle, evaluate } from '../core/puzzle.js';
import { buildReel, finishIndex } from '../core/reel.js';
import { markSolved } from './progress.js';
import { CHAPTERS } from '../data/puzzles/index.js';
import { tipHtml, bindTips } from './guide.js';
import { recordPuzzle, puzzleSkeleton } from '../core/puzzleProgress.js';
import { LOGICAL_W, LOGICAL_H } from '../render/canvas.js';
import { preview } from '../core/preview.js';
import { describeIntent } from '../core/intent.js';
import { summarize } from '../core/summary.js';
import { getMoveDef, defaultParams, moveBlocker } from '../core/moves.js';
import { ENEMIES } from '../data/enemies.act1.js';
import { FIGHTER_MOVES } from '../data/moves.fighter.js';
import { ArenaView } from '../render/arenaView.js';
import { poseFor } from '../render/poses.js';
import { lerpPose, ease } from '../render/skeleton.js';
import { ageFloaters, ageBursts, calloutFor } from '../render/fx.js';
import { playSfx, sfxForEvent } from '../platform/audio.js';
import { buildTimeline } from './timeline.js';
import { KI_MAX, FORMS } from '../data/moves.ascendant.js';
import { HYPE_MAX, contentById } from '../data/moves.contestant.js';
import { CARDS, ANKH_MAX } from '../data/cards.js';
import { makeReplay, pushReplay } from '../core/replay.js';
import { encodeText } from '../platform/codec.js';
import { replayToText } from '../core/replay.js';

const CORE = ['hold', 'step', 'guard'];
const TICKS_PER_SEC = 8;

const esc = (/** @type {string} */ t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] || c));

/** @param {number|null} adv */
const advText = (adv) => (adv === null ? '?' : adv > 0 ? `+${adv}` : adv < 0 ? `−${-adv}` : '±0');

/** @type {import('./router.js').ScreenFactory} */
export function createBattleScreen(router, params) {
  const P = params || {};
  /** @type {import('../core/puzzle.js').Puzzle|null} */
  const puzzle = P.puzzle || null;
  const AI = puzzle ? { ai: scriptAi(puzzle) } : AI_OPTS;
  const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('arena'));
  const stageId = (P.setup && P.setup.stage && P.setup.stage.id) || (P.resume && P.resume.stage && P.resume.stage.id) || `act${(ENEMIES[P.enemy] && ENEMIES[P.enemy].act) || 1}`;
  const view = new ArenaView(canvas, (P.setup && P.setup.stage && P.setup.stage.width) || (P.resume && P.resume.stage && P.resume.stage.width) || 12, stageId);
  const tutorial = !!(P.tutorial && puzzle);
  /** Local Versus (spec 18.8): { names: [string, string], setup } */
  const V = P.versus || null;
  let actor = 0;
  /** @type {Record<number, {id: string, params: any}>} */
  let picks = {};
  let whatIf = 'hold';
  const fid = (/** @type {number} */ i) => (i === 0 ? 'player' : 'enemy');
  const reduceMotion = reduceMotionSetting();

  let state = fresh();
  function fresh() {
    if (V) return startBattle(V.setup, {});
    if (puzzle) return startPuzzle(puzzle);
    if (P.resume) return JSON.parse(JSON.stringify(P.resume));
    if (P.setup) return startBattle(P.setup, AI);
    return startBattle({ seed: P.seed || 'practice', player: { defId: 'fighter', charms: P.charms || [], ...(P.loadout && P.loadout.length ? { loadout: P.loadout } : {}), upgrades: P.upgrades || {} }, enemy: { defId: P.enemy || 'dummy' } }, AI);
  }

  /** @type {string|null} */ let selected = null;
  /** @type {string|null} */ let hovered = null;
  /** @type {Record<string, Record<string, any>>} */ const paramVals = {};
  /** @type {any} */ let pv = null;
  let scrub = 0;
  /** @type {any} */ let anim = null;
  /** @type {import('../render/fx.js').Floater[]} */ let floaters = [];
  /** @type {{power:number, age:number, life:number}|null} */ let shake = null;
  /** @type {import('../render/fx.js').Burst[]} */ let bursts = [];
  const flashEl = document.createElement('div');
  flashEl.className = 'hit-flash';
  let flash = 0;
  let paused = false;
  /** @type {any[]} */ let runs = [];
  let puzzleDone = false;
  /** @type {string[]} */ let undoStack = [];
  let hintUsedEver = false;
  const devMode = new URLSearchParams(location.search).get('dev') === '1';
  const startHp = state.fighters[0].hp;
  /** @type {{k:number, age:number, life:number}|null} */ let push = null;
  let fast = false;
  let tl = buildTimeline({ frames: [] }, ['You', ''], () => {});

  const el = document.createElement('div');
  el.className = 'battle';
  el.innerHTML = `
    <div class="hud hud-left window"><div class="hud-name">You</div>
      <div class="bar"><span class="bar-label">HP</span><div class="bar-track"><div class="bar-fill hp" id="p-hp"></div></div><span class="bar-num" id="p-hp-n"></span></div>
      <div class="bar"><span class="bar-label">STA</span><div class="pips" id="p-sta"></div></div>
      <div class="bar"><span class="bar-label">GRD</span><div class="pips guard" id="p-grd"></div></div>
      <div class="bar hidden" id="p-ankh-row"><span class="bar-label">ANKH</span><div class="pips ankh" id="p-ankh"></div></div>
      <div class="c-text hidden" id="p-deck-note"></div>
      <div class="bar hidden" id="p-dice-row"><span class="bar-label">DICE</span><div class="dice" id="p-dice"></div></div>
      <div class="bar hidden" id="p-hype-row"><span class="bar-label">HYPE</span><div class="pips hype" id="p-hype"></div></div>
      <div class="c-text hidden" id="p-hype-note"></div>
      <div class="bar hidden" id="p-ki-row"><span class="bar-label">KI</span><div class="pips ki" id="p-ki"></div><span class="form-badge" id="p-form"></span></div></div>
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
    <div class="puzzle-bar window hidden" id="puzzle"></div>
    <div class="letterbox top"></div><div class="letterbox bottom"></div><div class="reel-tag">&#9654; REPLAY</div>
    <div class="overlay hidden window" id="overlay"></div>`;
  el.appendChild(flashEl);
  if (P.onEnd && !puzzle && !V) el.insertAdjacentHTML('beforeend', tipHtml(state.stage.edges.left === 'cliff' || state.stage.edges.right === 'cliff' ? 'cliff' : 'fight'));
  bindTips(el);
  if (tutorial && P.simple) el.classList.add('simple');   // lessons 1 and 2: intent, moves and Commit only
  /** @param {string} id */
  const $ = (id) => /** @type {HTMLElement} */ (el.querySelector('#' + id));

  const player = () => state.fighters[actor];
  const enemy = () => state.fighters[1 - actor];
  const enemyName = () => (V ? V.names[1 - actor] : ENEMIES[enemy().defId].name);
  const handIds = () => [...new Set(/** @type {string[]} */ (player().classData.hand || []))].map((c) => `card:${c}`);
  const handCount = (/** @type {string} */ id) => /** @type {string[]} */ (player().classData.hand || []).filter((c) => `card:${c}` === id).length;
  const moveIds = () => [...CORE, ...player().loadout.slice(0, 8), ...(player().classData.weapon ? [/** @type {any} */ (player().classData.weapon).id] : []), ...handIds()];
  const activeMove = () => hovered || selected;
  const finished = () => state.result !== null || puzzleDone;
  const busy = () => anim !== null || finished() || paused;

  /** @param {string} id */
  function paramsFor(id) {
    const def = /** @type {any} */ (getMoveDef(player(), id));
    return { ...defaultParams(def), ...(paramVals[id] || {}) };
  }

  /** @param {string} id */
  function legal(id) {
    const def = /** @type {any} */ (getMoveDef(player(), id));
    if (!def) return { ok: false, reason: 'unknown' };
    const why = moveBlocker(player(), def, state, paramsFor(id));
    return why ? { ok: false, reason: why } : { ok: true, reason: '' };
  }

  function refreshPreview() {
    const id = activeMove();
    pv = null;
    if (id && !anim && !state.result) {
      const other = state.fighters[1 - actor];
      const also = V && other && !other.queued && isActionable(other) ? [{ fighterId: other.id, moveId: whatIf, params: whatIf === 'hold' ? { duration: 1 } : defaultParams(/** @type {any} */ (getMoveDef(other, whatIf))) }] : [];
      const r = preview(state, { moveId: id, params: paramsFor(id), fighterId: fid(actor), also });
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
      if (i === 0 && pv.before[i].ki !== null) add(names[i], 'Ki', pv.before[i].ki, pv.after[i].ki);
      if (i === 0 && pv.before[i].hype !== null) add(names[i], 'Hype', pv.before[i].hype, pv.after[i].hype);
      if (i === 0 && pv.before[i].ankh !== null) add(names[i], 'Ankh', pv.before[i].ankh, pv.after[i].ankh);
      if (i === 0 && pv.before[i].dieA !== null) { add(names[i], 'Die 1', pv.before[i].dieA, pv.after[i].dieA); add(names[i], 'Die 2', pv.before[i].dieB, pv.after[i].dieB); }
      add(names[i], 'Guard', pv.before[i].guard, pv.after[i].guard);
    }
    if (pv.advantage !== null && pv.advantage !== undefined) out.push(`<span class="chip adv">Adv ${advText(pv.advantage)}</span>`);
    box.innerHTML = out.join('');
  }

  let touchTap = false;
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
      b.innerHTML = `<span class="key">${i + 1}</span><span class="mname">${def.name}${'+'.repeat((player().upgrades[id] || 0))}${handCount(id) > 1 ? ` x${handCount(id)}` : ''}</span><span class="pips mini">${'<i></i>'.repeat(def.cost || 0)}${'<i class="ankh"></i>'.repeat(/** @type {any} */ (def).ankhCost || 0)}</span>`;
      b.addEventListener('mouseenter', () => { hovered = id; refreshPreview(); });
      b.addEventListener('mouseleave', () => { if (hovered === id) { hovered = null; refreshPreview(); } });
      b.addEventListener('click', () => {
        // Touch: tap to preview, tap again to commit (spec M9). Mouse and keyboard keep select-then-commit.
        if (touchTap && selected === id && legal(id).ok && !busy()) { touchTap = false; commit(); return; }
        select(id);
      });
      b.addEventListener('pointerdown', (ev) => { touchTap = ev.pointerType === 'touch'; });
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
      const label = { dir: 'Direction', duration: 'Ticks', stance: 'Stance', cells: 'Cells', charge: 'Charge', offset: 'Cells ahead', guardian: 'Guardian #', card: 'Search for', die: 'Which die' }[/** @type {'dir'} */ (prm.key)] || prm.key;
      const shown = prm.key === 'card' ? (CARDS[vals[prm.key]] ? CARDS[vals[prm.key]].name : vals[prm.key]) : prm.key === 'guardian' || prm.key === 'die' ? vals[prm.key] + 1 : vals[prm.key];
      wrap.innerHTML = `<button type="button" class="pbtn">&#9664;</button><span class="pval">${label}: ${shown}</span><button type="button" class="pbtn">&#9654;</button>`;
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
    if (V) {
      const other = state.fighters[1 - actor];
      const free = other && !other.queued && isActionable(other);
      const opts = free ? ['hold', ...other.loadout.slice(0, 8)] : [];
      $('intent').innerHTML = state.result ? '' : `<div class="i-label">${esc(V.names[1 - actor])}</div><div class="i-title">${free ? 'Picks in secret' : 'Is mid-move'}</div>${free ? `<div class="i-line">Preview a guess: if they chose </div><select id="whatif">${opts.map((o) => `<option value="${o}" ${o === whatIf ? 'selected' : ''}>${o === 'hold' ? 'Hold' : esc(/** @type {any} */ (getMoveDef(other, o)).name)}</option>`).join('')}</select>` : '<div class="i-line">You are the only one choosing now.</div>'}`;
      const sel = /** @type {HTMLSelectElement|null} */ ($('intent').querySelector('#whatif'));
      if (sel) sel.addEventListener('change', () => { whatIf = sel.value; refreshPreview(); });
      return;
    }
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
    if (enemy().classData.wary) lines.push('Wary: it will not step onto a snare.');
    const warn = h && it.activeFromTick ? `<div class="i-warn">&#9888; Hits on tick ${it.activeFromTick}: stay out of the red cells or block ${h.height === 'low' ? 'low' : h.height === 'overhead' ? 'high' : 'standing'}</div>` : '';
    box.innerHTML = `${warn}<div class="i-label">${enemyName()} ${it.status === 'acting' ? 'is doing' : 'intends'}</div><div class="i-title">${it.name}</div>${lines.map((l) => `<div class="i-line">${l}</div>`).join('')}`;
  }

  /** @param {any} snap the snapshot-like object being shown */
  function renderHud(snap) {
    const p = snap.fighters[actor], e = snap.fighters[1 - actor];
    if (V) { const hn = /** @type {HTMLElement} */ (el.querySelector('.hud-left .hud-name')); hn.textContent = V.names[actor]; }
    $('p-hp').style.width = `${Math.max(0, (p.hp / player().maxHp) * 100)}%`;
    $('p-hp-n').textContent = `${Math.max(0, p.hp)}/${player().maxHp}`;
    $('e-hp').style.width = `${Math.max(0, (e.hp / enemy().maxHp) * 100)}%`;
    $('e-hp-n').textContent = `${Math.max(0, e.hp)}/${enemy().maxHp}`;
    $('e-name').textContent = enemyName();
    $('p-sta').innerHTML = Array.from({ length: player().maxStamina }, (_, i) => `<i class="${i < p.stamina ? 'on' : ''}"></i>`).join('');
    $('p-grd').innerHTML = Array.from({ length: player().maxGuard }, (_, i) => `<i class="${i < p.guard ? 'on' : ''}"></i>`).join('');
    $('turn').textContent = V ? `Turn ${state.turn + 1} \u00B7 ${V.names[actor]} choosing` : `Turn ${state.turn + 1}`;
    const hasDuel = !!p.duel;
    $('p-ankh-row').classList.toggle('hidden', !hasDuel);
    $('p-deck-note').classList.toggle('hidden', !hasDuel);
    if (hasDuel) {
      $('p-ankh').innerHTML = Array.from({ length: ANKH_MAX }, (_, i) => `<i class="${i < p.duel.ankh ? 'on' : ''}"></i>`).join('');
      const gs = (snap.entities || []).filter((/** @type {any} */ e) => e.kind === 'guardian');
      $('p-deck-note').textContent = `Hand ${p.duel.hand.length}/7 | Deck ${p.duel.deck}${p.duel.top ? ` (next: ${CARDS[p.duel.top].name})` : ''} | Discard ${p.duel.discard}${gs.length ? ` | Guardians ${gs.length}/3` : ''}`;
    }
    const hasDice = !!p.rogue;
    $('p-dice-row').classList.toggle('hidden', !hasDice);
    if (hasDice) $('p-dice').innerHTML = p.rogue.dice.map((/** @type {number} */ d) => `<b class="die">${d}</b>`).join('') + (p.rogue.cloak > 0 ? `<span class="cloak-tag">cloaked ${p.rogue.cloak}</span>` : '');
    const hasHype = p.hype !== null && p.hype !== undefined;
    $('p-hype-row').classList.toggle('hidden', !hasHype);
    $('p-hype-note').classList.toggle('hidden', !hasHype);
    if (hasHype) {
      const marks = player().classData.fourth ? [5, 10, 15, 20] : [5, 10, 15];
      $('p-hype').innerHTML = Array.from({ length: HYPE_MAX }, (_, i) => `<i class="${i < p.hype ? 'on' : ''}${marks.includes(i + 1) ? ' mark' : ''}"></i>`).join('');
      const w = p.weapon;
      const crates = (snap.entities || []).filter((/** @type {any} */ e) => e.kind === 'crate').map((/** @type {any} */ e) => `Crate: ${contentById(e.contents).name} at cell ${e.pos}${e.landed ? '' : ` in ${e.in}`}`);
      const next = marks.find((m) => m > p.hype);
      $('p-hype-note').textContent = [w ? `Weapon: ${/** @type {any} */ (getMoveDef(player(), w.id)).name} (${w.dur} left)` : '', ...crates, next ? `Next crate at ${next} Hype` : ''].filter(Boolean).join(' | ');
    }
    const hasKi = p.ki !== null && p.ki !== undefined;
    $('p-ki-row').classList.toggle('hidden', !hasKi);
    if (hasKi) {
      const f = p.form && p.form !== 'base' ? p.form : '';
      $('p-ki').innerHTML = Array.from({ length: KI_MAX }, (_, i) => `<i class="${i < p.ki ? 'on' : ''}${[4, 6, 8].includes(i + 1) ? ' mark' : ''}"></i>`).join('');
      $('p-form').textContent = f ? FORMS[f].name : 'Base';
    }
  }

  /** The commit button and the move bar reflect whether input is allowed. */
  function refreshControls() {
    const id = selected;
    ($('commit')).toggleAttribute('disabled', busy() || !id || !legal(id).ok);
  }

  /** @type {Record<string, number>} */
  const usedMoves = {};
  function commit() {
    const id = selected;
    if (busy() || !id || !legal(id).ok) return;
    const startSnap = snapshotState(state);
    if (puzzle) undoStack.push(JSON.stringify(state));
    if (V) {
      picks[actor] = { id, params: paramsFor(id) };
      const need = state.fighters.map((f, i) => (!f.queued && isActionable(f) ? i : -1)).filter((i) => i >= 0);
      const rest = need.filter((i) => !picks[i]);
      if (rest.length) { passCard(rest[0]); return; }
      for (const i of need) { const q = picks[i]; const rr = commitChoice(state, fid(i), q.id, q.params); if (!rr.ok) commitChoice(state, fid(i), 'hold', { duration: 1 }); }
      picks = {};
    } else {
      const r = commitChoice(state, 'player', id, paramsFor(id));
      if (!r.ok) return;
    }
    usedMoves[id] = (usedMoves[id] || 0) + 1;
    const run = runUntilHalt(state, 'live', AI);
    runs.push(run);
    pv = null; hovered = null;
    anim = { frames: [startSnap, ...run.frames], i: 0, u: 0, hold: 0, started: false, run };
    renderTimeline();
    if (puzzle) renderPuzzle();
    $('summary').textContent = '';
    $('chips').replaceChildren();
    refreshControls();
  }

  /** Full-screen hand-off between two players at one computer. @param {number} next */
  function passCard(next) {
    const box = $('overlay');
    box.classList.remove('hidden');
    box.classList.add('pass');
    box.innerHTML = `<div class="o-title">Pass to ${esc(V.names[next])}</div><div class="o-text">${esc(V.names[1 - next])}: look away. Your pick is saved and hidden.</div><button class="btn big" id="ready" type="button">I am ${esc(V.names[next])}: show my moves</button>`;
    $('ready').addEventListener('click', () => { box.classList.add('hidden'); box.classList.remove('pass'); actor = next; selected = null; hovered = null; pv = null; whatIf = 'hold'; renderMoveBar(); renderIntent(); renderTimeline(); renderSummary(); renderChips(); refreshControls(); renderHud(snapshotState(state)); });
  }

  function nextActor() {
    if (!V) return;
    const free = state.fighters.map((f, i) => (!f.queued && isActionable(f) ? i : -1)).filter((i) => i >= 0);
    actor = free.length ? free[0] : 0;
    whatIf = 'hold';
  }

  function finishAnim() {
    const run = anim.run;
    nextActor();
    anim = null;
    floaters = [];
    renderMoveBar();
    renderIntent();
    const summ = summarize(state, run);
    $('summary').textContent = summ;
    if (!puzzle && !V) app.lastReplay = makeReplay(state);
    if (puzzle && evaluate(state, puzzle, startHp) !== 'ongoing') puzzleDone = true;
    if (puzzle) renderPuzzle();
    if (finished()) showResult();
    else if (P.onDecision) P.onDecision(state);
    refreshControls();
  }

  function showResult() {
    const box = $('overlay');
    box.classList.remove('hidden');
    const replay = '<button class="btn" id="replay" type="button">Watch replay (R)</button>';
    if (puzzle) {
      const won = evaluate(state, puzzle, startHp) === 'won';
      let reward = '';
      if (won) {
        markSolved(puzzle.id);
        const ch = CHAPTERS.find((c) => c.puzzles.some((p) => p.id === puzzle.id));
        if (ch) {
          const r = recordPuzzle(app.save.meta, puzzle, ch, { hintUsed: hintUsedEver, turns: state.turn });
          app.persist();
          reward = `<div class="o-text">${'&#9733;'.repeat(r.stars)}${'&#9734;'.repeat(3 - r.stars)}${r.stars < 3 ? (hintUsedEver ? ' (no hint for 2 stars)' : ' (fewer turns for 3 stars)') : ''}${r.embers ? ` +${r.embers} Embers` : ''}${r.unlocked ? `<br>Chapter complete! ${FIGHTER_MOVES[r.unlocked] ? FIGHTER_MOVES[r.unlocked].name : r.unlocked} unlocked at the Weaponsmith.` : (r.chapterDone ? '<br>Chapter complete!' : '')}</div>`;
        }
      }
      const next = P.next;
      const lastLesson = tutorial && !next;
      box.innerHTML = `<div class="o-title">${won ? 'SOLVED' : 'NOT QUITE'}</div><div class="o-text">${won ? puzzle.title : 'Try another approach. Previews are free.'}</div>${reward}
        ${replay}<button class="btn" id="again" type="button">${won ? 'Play again' : 'Try again'}</button>${won && next ? '<button class="btn" id="next" type="button">Next puzzle</button>' : ''}<button class="btn" id="quit" type="button">Back to menu</button>`;
      if (won && next) $('next').addEventListener('click', () => router.show('battle', next));
      if (lastLesson && won) {
        box.insertAdjacentHTML('beforeend', '<button class="btn big" id="finish" type="button">Finish: go to the Hearth</button>');
        $('finish').addEventListener('click', () => { app.save.meta.intro = { done: true, all: !!(app.save.meta.intro && app.save.meta.intro.all) }; app.persist(); router.show('hearth'); });
      }
    } else if (V) {
      const w = state.result ? (state.result.winner === 'player' ? 0 : state.result.winner === 'enemy' ? 1 : -1) : -1;
      box.innerHTML = `<div class="o-title">${w < 0 ? 'DRAW' : esc(V.names[w]) + ' WINS THE ROUND'}</div>${replay}<button class="btn" id="cont" type="button">Continue</button>`;
      $('cont').addEventListener('click', () => P.onEnd(state, usedMoves));
    } else {
      const won = state.result && state.result.winner === 'player';
      const buttons = P.onEnd ? '<button class="btn" id="cont" type="button">Continue</button>' : '<button class="btn" id="again" type="button">Fight again</button><button class="btn" id="quit" type="button">Back to menu</button>';
      box.innerHTML = `<div class="o-title">${won ? 'VICTORY' : 'DEFEAT'}</div><div class="o-text">${won ? `${enemyName()} is down.` : 'You were knocked out.'}</div>
        ${replay}${buttons}`;
      if (P.onEnd) $('cont').addEventListener('click', () => P.onEnd(state, usedMoves));
      // Save the replay automatically (the newest 20); the player can star it or copy a share link.
      const rp = makeReplay(state);
      if (rp) {
        const entry = { replay: rp, kept: false, label: `${won ? 'Won' : 'Lost'} vs ${enemyName()} (${state.turn} turns)` };
        app.save.replays = pushReplay(app.save.replays || [], entry);
        app.persist();
        box.insertAdjacentHTML('beforeend', '<button class="btn" id="keep" type="button">Keep replay</button><button class="btn" id="share" type="button">Copy share link</button>');
        $('keep').addEventListener('click', () => { entry.kept = true; app.persist(); $('keep').textContent = 'Kept'; });
        $('share').addEventListener('click', async () => { const code = await encodeText(replayToText(rp)); try { await navigator.clipboard.writeText(`${location.origin}${location.pathname}#replay=${code}`); $('share').textContent = 'Link copied'; } catch { $('share').textContent = code.slice(0, 20) + '...'; } });
      }
    }
    $('replay').addEventListener('click', startReel);
    if (!V && (!P.onEnd || puzzle)) { $('again').addEventListener('click', reset); $('quit').addEventListener('click', () => router.show('menu')); }
  }

  /** The Fight Reel (spec 19): every frame of the fight back to back, with film touches. */
  function startReel() {
    const frames = buildReel(runs);
    if (!frames.length) return;
    $('overlay').classList.add('hidden');
    el.classList.add('reeling');
    floaters = []; shake = null; push = null;
    anim = { frames, i: 0, u: 0, hold: 0, started: false, reel: true, fin: finishIndex(frames) };
  }

  function endReel() {
    anim = null; floaters = []; shake = null; push = null;
    el.classList.remove('reeling');
    showResult();
  }

  function reset() {
    state = fresh(); runs = []; undoStack = []; puzzleDone = false; selected = null; hovered = null; pv = null; anim = null; floaters = [];
    $('overlay').classList.add('hidden');
    renderMoveBar(); renderIntent(); renderTimeline(); renderSummary(); renderChips(); refreshControls(); renderPuzzle();
  }

  /** Puzzle Undo: take back the last turn. */
  function undo() {
    if (!puzzle || anim || !undoStack.length) return;
    state = JSON.parse(/** @type {string} */ (undoStack.pop()));
    runs.pop(); puzzleDone = false; selected = null; hovered = null; pv = null; floaters = [];
    $('overlay').classList.add('hidden');
    renderMoveBar(); renderIntent(); renderTimeline(); renderSummary(); renderChips(); refreshControls(); renderPuzzle();
  }

  function togglePause() {
    paused = !paused;
    const box = $('overlay');
    if (paused) {
      box.classList.remove('hidden');
      box.innerHTML = `<div class="o-title">PAUSED</div><button class="btn" id="resume" type="button">Resume</button><button class="btn" id="quit" type="button">Back to title</button>`;
      $('resume').addEventListener('click', togglePause);
      $('quit').addEventListener('click', () => router.show(P.onEnd ? 'hearth' : 'menu'));
    } else if (!finished()) box.classList.add('hidden');
    refreshControls();
  }

  // ---- drawing -------------------------------------------------------------------------------------------------
  /** @param {any} f a snapshot fighter @param {number} t */
  const figureOf = (f, t) => ({ defId: f.defId, pos: f.pos, facing: f.facing, pose: poseFor(f, t), ki: f.ki, form: f.form, hype: f.hype });

  /** @param {any} a @param {any} b @param {number} u @param {number} t */
  function lerpFigure(a, b, u, t) {
    const k = ease(u);
    return {
      defId: b.defId, pos: a.pos + (b.pos - a.pos) * k, facing: b.facing, ki: b.ki, form: b.form, hype: b.hype,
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
    bursts = ageBursts(bursts, dt);
    if (flash > 0) flash -= dt;
    if (push) { push.age += dt; if (push.age >= push.life) push = null; }
    if (shake) { shake.age += dt; if (shake.age >= shake.life) shake = null; }
    let figures, snapForHud;
    if (anim) {
      const slow = anim.reel && !reduceMotion && Math.abs(anim.i - anim.fin) <= 3 ? 0.3 : 1;
      const rate = (anim.reel ? (fast ? 24 : 12) : (fast ? 24 : TICKS_PER_SEC)) * slow * app.save.settings.animSpeed;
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
          if (e.type === 'hit' || e.type === 'block') {
            const hp = view.headPoint(fr.fighters[(e.defender || 'enemy') === 'player' ? 0 : 1].pos);
            bursts.push({ x: hp.x, y: hp.y + 38, age: 0, life: e.type === 'hit' ? 0.4 : 0.25, power: e.type === 'hit' ? 2 + (e.damage || 1) : 1 });
          }
          {
            const snd = sfxForEvent(e);
            if (snd) playSfx(snd);
            const at = view.headPoint(fr.fighters[(e.defender || 'enemy') === 'player' ? 0 : 1].pos);
            if (e.type === 'block') bursts.push({ x: at.x, y: at.y + 38, age: 0, life: 0.3, power: 1, kind: 'spark' });
            else if (e.type === 'parry') bursts.push({ x: at.x, y: at.y + 38, age: 0, life: 0.5, power: 2, kind: 'ring' });
            else if (e.type === 'knockdown' || e.type === 'wallSplat') bursts.push({ x: at.x, y: at.y + 120, age: 0, life: 0.6, power: 1, kind: 'dust' });
            else if (e.type === 'hazard') bursts.push({ x: at.x, y: at.y + 130, age: 0, life: 0.5, power: 1, kind: 'flame' });
          }
          if (e.type === 'hit' && !reduceMotion) {
            if (app.save.settings.hitStop) { flash = 0.07; }
            if (app.save.settings.screenShake) shake = { power: Math.min(9, 4 + (e.damage || 0)), age: 0, life: 0.3 };
            if (app.save.settings.hitStop) anim.hold = 0.18; // hit-stop
            if (anim.reel) push = { k: 0.16, age: 0, life: 0.6 };
          }
        }
      }
      if (anim.i >= anim.frames.length - 1) { if (anim.reel) endReel(); else finishAnim(); }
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
    const intent = V || anim || finished() ? [] : describeIntent(state).cells;
    const zoom = push ? { k: 1 + push.k * Math.sin(Math.PI * push.age / push.life), x: LOGICAL_W / 2, y: LOGICAL_H * 0.6 } : undefined;
    if (!anim && !finished() && !paused) {
      const ig = intentGhost(t);
      if (ig) ghosts.push(ig);
    }
    const projs = anim ? (anim.frames[Math.min(anim.i + 1, anim.frames.length - 1)].projectiles || []) : (pv && pv.frames.length ? pv.frames[Math.min(scrub, pv.frames.length - 1)].projectiles : snapshotState(state).projectiles);
    /** @type {{cell:number, kind:string, in:number, planned?: boolean}[]} */
    const hz = [];
    const addHz = (/** @type {any[]} */ list, /** @type {number} */ tick) => { for (const h of list) for (const c of h.cells) hz.push({ cell: c, kind: h.kind, in: h.activeOnTick - tick }); };
    if (anim) { const fr = anim.frames[Math.min(anim.i + 1, anim.frames.length - 1)]; addHz(fr.hazards || [], fr.tick); }
    else if (pv && pv.frames.length) { const fr = pv.frames[Math.min(scrub, pv.frames.length - 1)]; addHz(fr.hazards || [], fr.tick); }
    else if (!finished()) {
      addHz(state.hazards || [], state.tick);
      if (!V) for (const h of describeIntent(state).hazards) for (const c of h.cells) hz.push({ cell: c, kind: h.kind, in: h.activeIn, planned: true });
    }
    /** @type {any[]} */
    let ents = [];
    if (anim) ents = anim.frames[Math.min(anim.i + 1, anim.frames.length - 1)].entities || [];
    else if (pv && pv.frames.length) ents = pv.frames[Math.min(scrub, pv.frames.length - 1)].entities || [];
    else ents = snapshotState(state).entities || [];
    if (V) ents = ents.map((e) => ((e.kind === 'snare' || e.kind === 'tripwire') && e.ownerId !== fid(actor) ? { ...e, kind: 'facedown' } : e));
    ents = ents.map((e) => ({ ...e, label: e.kind === 'crate' && e.contents ? contentById(e.contents).name : undefined }));
    view.draw({ stage: state.stage, figures, ghosts, dangerCells: intent, hazards: hz, entities: ents, floaters, bursts, projectiles: projs, shake: shake || undefined, zoom, time: t });
    flashEl.style.opacity = flash > 0 ? '0.55' : '0';
    raf = requestAnimationFrame(frame);
  }

  /** The enemy's queued attack, shown as a red ghost at its striking moment, so the threat is visible without hovering. @param {number} t */
  function intentGhost(t) {
    const f = enemy();
    if (!f.queued || f.action) return null;
    const it = describeIntent(state);
    if (!it.hit) return null;
    const fig = poseFor({ defId: f.defId, moveId: f.queued.moveId, params: f.queued.params, phase: 'active', phaseTick: 1, posture: 'stand', stunKind: null }, t);
    return { figure: { defId: f.defId, pos: f.pos, facing: f.facing, pose: fig }, who: /** @type {'enemy'} */ ('enemy') };
  }

  // ---- input ---------------------------------------------------------------------------------------------------
  /** @param {KeyboardEvent} e */
  function onKey(e) {
    if (e.repeat && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const k = e.key;
    if (anim && anim.reel) {
      if (k === ' ' || k === 'Enter' || k === 'Escape') endReel();
      else if (k === 'r' || k === 'R') startReel();
      else if (k === 'f' || k === 'F') fast = !fast;
      e.preventDefault();
      return;
    }
    if (finished() && (k === 'r' || k === 'R') && !paused) { startReel(); return; }
    if (k === 'Escape') { if (!anim && !state.result && !paused && selected) { selected = null; renderMoveBar(); refreshPreview(); refreshControls(); } else if (!finished()) togglePause(); return; }
    if (paused || finished()) return;
    if (k === 'f' || k === 'F') { fast = !fast; return; }
    if (anim) return;
    if (/^[0-9]$/.test(k)) { const id = moveIds()[(Number(k) + 9) % 10]; if (id) select(id); return; }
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

  /** Puzzle bar: the goal text, a hint button and the tutorial coach marks. */
  let coachI = 0, hintShown = false;
  function renderPuzzle() {
    const box = $('puzzle');
    el.querySelectorAll('.coach-hl').forEach((n) => n.classList.remove('coach-hl'));
    if (!puzzle) return;
    box.classList.remove('hidden');
    const c = puzzle.coach && coachI < puzzle.coach.length ? puzzle.coach[coachI] : null;
    if (c) { const t = el.querySelector('#' + c.target) || el.querySelector('.' + c.target); if (t) t.classList.add('coach-hl'); }
    box.innerHTML = `<div class="p-text"><b>${puzzle.title}</b> &mdash; ${puzzle.text}</div>
      ${c ? `<div class="coach">${c.text} <button class="btn small" id="coach-next" type="button">${coachI + 1 < (puzzle.coach || []).length ? 'Next' : 'Got it'}</button></div>` : ''}
      <div class="p-actions"><button class="btn small" id="hint" type="button">Hint</button><button class="btn small" id="undo" type="button" ${undoStack.length && !anim ? '' : 'disabled'}>Undo</button><button class="btn small" id="restart" type="button">Restart</button>${tutorial ? '<button class="btn small" id="skiptut" type="button">Skip tutorial</button>' : ''}${devMode ? '<button class="btn small" id="devsave" type="button">Save as puzzle</button>' : ''}</div>
      ${hintShown ? `<div class="hint">${puzzle.hint}</div>` : ''}`;
    const cn = box.querySelector('#coach-next');
    if (cn) cn.addEventListener('click', () => { coachI++; renderPuzzle(); });
    box.querySelector('#hint').addEventListener('click', () => { hintShown = true; hintUsedEver = true; renderPuzzle(); });
    box.querySelector('#undo').addEventListener('click', undo);
    const sk = box.querySelector('#skiptut');
    if (sk) sk.addEventListener('click', () => { app.save.meta.intro = { done: true, all: !!(app.save.meta.intro && app.save.meta.intro.all) }; app.persist(); router.show('hearth'); });
    const ds = box.querySelector('#devsave');
    if (ds) ds.addEventListener('click', () => { const t = puzzleSkeleton(state.setup); console.log(t); try { navigator.clipboard.writeText(t); } catch { /* console only */ } ds.textContent = 'Copied'; });
    box.querySelector('#restart').addEventListener('click', reset);
    box.style.cursor = 'grab';
  }

  // The puzzle bar can be dragged out of the way (drag anywhere that is not a button).
  {
    const box = $('puzzle');
    /** @type {{x:number,y:number,l:number,t:number}|null} */ let drag = null;
    box.addEventListener('pointerdown', (e) => {
      if (/** @type {HTMLElement} */ (e.target).closest('button')) return;
      const r = box.getBoundingClientRect(), pr = el.getBoundingClientRect();
      drag = { x: e.clientX, y: e.clientY, l: r.left - pr.left, t: r.top - pr.top };
      box.setPointerCapture(e.pointerId);
    });
    box.addEventListener('pointermove', (e) => {
      if (!drag) return;
      box.style.right = 'auto'; box.style.left = `${drag.l + e.clientX - drag.x}px`; box.style.top = `${drag.t + e.clientY - drag.y}px`;
    });
    box.addEventListener('pointerup', () => { drag = null; });
  }

  renderMoveBar(); renderIntent(); renderTimeline(); renderSummary(); refreshControls(); renderPuzzle();
  raf = requestAnimationFrame(frame);
  return {
    el,
    destroy() { cancelAnimationFrame(raf); window.removeEventListener('keydown', onKey); void lastSnap; },
  };
}
