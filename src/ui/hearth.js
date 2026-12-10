// @ts-check
// The Hearth (spec 8): the home screen. A low-poly stronghold; click a building to open its panel.
import { app, applySettings } from './app.js';
import { startRun, resumeRun, hasRunInProgress } from './run.js';
import { LowResScreen } from '../render/screen.js';
import { LOW_RES } from '../render/canvas.js';
import { buildHearth, renderHearth, hitBoxes, BUILDING_ORDER } from '../render/hearth.js';
import { UPGRADES, BUILDINGS, CHARACTERS, SMITH_MOVES } from '../data/hearth.js';
import * as M from '../core/meta.js';
import { HEAT_LEVELS, HEAT_MAX } from '../data/heat.js';
import { tipHtml, bindTips } from './guide.js';
import { FIGHTER_MOVES } from '../data/moves.fighter.js';
import { playerMove } from '../core/moves.js';
import { FORMS } from '../data/moves.ascendant.js';
import { ACHIEVEMENTS } from '../data/moves.contestant.js';
import { CARDS, STARTER_DECKS } from '../data/cards.js';
import { encodeText } from '../platform/codec.js';
import { replayToText } from '../core/replay.js';
import { CHARMS } from '../data/charms.js';
import { ENEMIES } from '../data/enemies.act1.js';
import { serialize, deserialize } from '../core/save.js';

/** @param {string} s */
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] || c));

/** @type {import('./router.js').ScreenFactory} */
/** Settings: copy the last battle's replay (as a code) to the clipboard. */
async function copyDebug() {
  const rp = app.lastReplay || ((app.save.replays || [])[0] || {}).replay;
  if (!rp) return;
  const code = await encodeText(replayToText(rp));
  try { await navigator.clipboard.writeText(code); } catch { /* no clipboard: nothing to do */ }
}

export function createHearth(router) {
  const meta = () => app.save.meta;
  const el = document.createElement('div');
  el.className = 'hearth-screen';
  const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('arena'));
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  const screen = new LowResScreen(LOW_RES.w, LOW_RES.h);
  const scene = buildHearth();
  renderHearth(screen, scene);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(screen.canvas, 0, 0, canvas.width, canvas.height);
  const boxes = hitBoxes(scene);

  /** @type {string|null} */ let open = null;
  let hover = '';
  let confirmDelete = 0;
  let msg = app.notice || '';
  app.notice = null;

  const opened = () => M.hearthOpen(meta());
  const hotHtml = () => (opened() ? BUILDING_ORDER.map((id) => {
    const b = boxes[id];
    return `<button class="bld" data-b="${id}" type="button" style="left:${b.x * 100}%;top:${b.y * 100}%;width:${b.w * 100}%;height:${b.h * 100}%" aria-label="${BUILDINGS[id].name}"></button>`;
  }).join('') : '');

  /** Upgrade rows for one building. @param {string} id */
  function upgradeRows(id, cls) {
    return UPGRADES.filter((u) => u.building === id && (!cls || /** @type {any} */ (u).cls === cls)).map((u) => {
      const t = M.tierOf(meta(), u.id), c = M.nextCost(meta(), u.id);
      const btn = c === null ? '<span class="maxed">Maxed</span>' : `<button class="btn small" data-buy="${u.id}" type="button" ${meta().embers < c ? 'disabled' : ''}>Buy ${c} Embers</button>`;
      return `<div class="row"><div><b>${u.name}</b> <span class="tier">${t}/${u.costs.length}</span><div class="c-text">${esc(u.text)}</div></div>${btn}</div>`;
    }).join('');
  }

  function loadoutEditor() {
    const cur = M.startingLoadout(meta());
    const slots = M.bonuses(meta()).slots;
    const pool = M.startPool(meta());
    const cards = pool.map((id) => `<button class="btn charm ${cur.includes(id) ? 'on' : ''}" data-slot="${id}" title="${esc(/** @type {any} */ (playerMove(id)).text)}" type="button">${/** @type {any} */ (playerMove(id)).name}</button>`).join('');
    return `<h3>Moves you start each run with (${cur.length} of ${slots})</h3><p class="c-text">Click a move to add or remove it. More moves means more options, but a run also gives you new ones.</p><div class="menu-list">${cards}</div><button class="btn small" data-act="resetkit" type="button">Default kit</button>`;
  }

  function panel() {
    if (open === 'yard' || open === 'table' || open === 'quartermaster') return upgradeRows(open);
    if (open === 'smith') {
      const rows = SMITH_MOVES.map((id) => {
        const m = FIGHTER_MOVES[id], c = /** @type {number} */ (M.moveCost(id));
        const owned = meta().unlockedMoves.includes(id);
        const btn = owned ? '<span class="maxed">Unlocked</span>' : `<button class="btn small" data-unlock="${id}" type="button" ${meta().embers < c ? 'disabled' : ''}>Unlock ${c}</button>`;
        return `<div class="row"><div><b>${m.name}</b> <span class="tier">${m.rarity}</span><div class="c-text">${esc(m.text)}</div></div>${btn}</div>`;
      }).join('');
      return `${loadoutEditor()}<h3>Moves you can unlock (costs Embers)</h3><div class="scroll">${rows}</div>`;
    }
    if (open === 'shrine') {
      const owned = meta().characters || ['fighter'];
      const chars = CHARACTERS.map((c) => {
        let right = '<span class="maxed">Coming soon</span>';
        if (c.built && owned.includes(c.id)) right = M.classOf(meta()) === c.id ? '<span class="maxed">Playing</span>' : `<button class="btn small" data-play="${c.id}" type="button">Play as</button>`;
        else if (c.built) right = `<button class="btn small" data-char="${c.id}" type="button" ${meta().embers < c.cost ? 'disabled' : ''}>Unlock ${c.cost}</button>`;
        return `<div class="row"><div><b>${c.built ? c.name : '??? (masked)'}</b><div class="c-text">${esc(c.hint)}</div></div>${right}</div>`;
      }).join('');
      let more = '';
      if (owned.includes('ascendant')) {
        const have = meta().forms || [];
        more = '<h3>Forms (The Ascendant)</h3>' + Object.entries(FORMS).map(([id, f]) => `<div class="row"><div><b>${f.name}</b><div class="c-text">${esc(/** @type {any} */ (playerMove(f.moveId)).text)}</div></div>${have.includes(id) ? '<span class="maxed">Unlocked</span>' : `<button class="btn small" data-form="${id}" type="button" ${meta().embers < f.cost ? 'disabled' : ''}>Unlock ${f.cost}</button>`}</div>`).join('') + upgradeRows('shrine', 'ascendant');
      }
      if (owned.includes('duelist')) {
        const dc = meta().deckChoice || 'aggressive';
        const locked = Object.keys(CARDS).filter((id) => M.cardCost(meta(), id) !== null);
        more += '<h3>Starting deck (The Duelist)</h3>' + Object.entries(STARTER_DECKS).map(([id, d]) => `<div class="row"><div><b>${d.name}</b><div class="c-text">${esc(d.text)}</div></div>${dc === id ? '<span class="maxed">Chosen</span>' : `<button class="btn small" data-deck="${id}" type="button">Choose</button>`}</div>`).join('')
          + '<h3>Cards to unlock</h3><div class="scroll">' + (locked.length ? locked.map((id) => `<div class="row"><div><b>${CARDS[id].name}</b> <span class="tier">${CARDS[id].rarity}</span><div class="c-text">${esc(CARDS[id].text)}</div></div><button class="btn small" data-card="${id}" type="button" ${meta().embers < /** @type {number} */ (M.cardCost(meta(), id)) ? 'disabled' : ''}>Unlock ${M.cardCost(meta(), id)}</button></div>`).join('') : '<p>Every card is unlocked.</p>') + '</div>';
      }
      if (owned.includes('contestant')) more += '<h3>Sponsor Deals (The Contestant)</h3>' + upgradeRows('shrine', 'contestant');
      return `${chars}${more}${M.classOf(meta()) === 'duelist' ? '' : loadoutEditor()}`;
    }
    if (open === 'chronicle') {
      const s = meta().stats;
      const seen = Object.entries(meta().bestiary);
      const beasts = seen.length ? seen.map(([id, e]) => {
        const d = ENEMIES[id];
        if (!d) return '';
        const mv = d.moves.map((m) => `${m.name} (${m.startup}/${m.active}/${m.recovery}${m.hit ? `, ${m.hit.damage} dmg ${m.hit.height}` : ''})`).join('; ');
        return `<div class="row"><div><b>${d.name}</b> <span class="tier">HP ${d.hp}</span><div class="c-text">${esc(d.flavor || '')}</div><div class="c-text">${esc(mv)}</div></div><span class="tier">met ${e.seen} / beaten ${e.killed}</span></div>`;
      }).join('') : '<p class="c-text">No enemies recorded yet. Win a fight to fill the bestiary.</p>';
      const hist = meta().history.length ? meta().history.map((h) => `<li>${h.won ? 'Victory' : 'Fell'}: floor ${h.floors}, +${h.embers} Embers</li>`).join('') : '<li>No runs yet.</li>';
      return `<p>Runs ${s.runs} &middot; Wins ${s.wins} &middot; Falls ${s.deaths} &middot; Fights ${s.fights} &middot; Best floor ${s.bestFloor} &middot; ${(meta().fusions || []).length ? 'Fusions found ' + meta().fusions.length + ' &middot; ' : ''} ${meta().bestHeat ? 'Best Heat cleared ' + Object.entries(meta().bestHeat).map(([c, h]) => c + ' ' + h).join(', ') + ' &middot; ' : ''} Embers earned ${s.embersEarned}</p><h3>Achievements</h3><ul class="stats">${Object.entries(ACHIEVEMENTS).map(([id, a]) => `<li><b>${a.name}</b>: ${a.text} ${(meta().achievements || {})[id] ? `(earned ${(meta().achievements || {})[id]}x)` : '(not yet)'}</li>`).join('')}</ul><h3>Bestiary</h3><div class="scroll">${beasts}</div><h3>Recent runs</h3><ul class="stats">${hist}</ul>`;
    }
    if (open === 'settings') {
      const st = app.save.settings;
      return `<div class="row"><div><b>Animation speed</b></div><span>${[0.5, 1, 2].map((v) => `<button class="btn small ${st.animSpeed === v ? 'on' : ''}" data-speed="${v}" type="button">${v}x</button>`).join('')}</span></div>
        <div class="row"><div><b>Reduce motion</b></div><span>${['system', 'on', 'off'].map((v) => `<button class="btn small ${st.reduceMotion === v ? 'on' : ''}" data-rm="${v}" type="button">${v}</button>`).join('')}</span></div>
        <div class="row"><div><b>Sound</b></div><span><button class="btn small ${st.sound ? 'on' : ''}" data-tog="sound" type="button">${st.sound ? 'On' : 'Off'}</button></span></div>
        <div class="row"><div><b>Volume</b></div><input type="range" min="0" max="1" step="0.1" value="${st.volume}" data-vol aria-label="Volume"></div>
        <div class="row"><div><b>Screen shake</b></div><span><button class="btn small ${st.screenShake ? 'on' : ''}" data-tog="screenShake" type="button">${st.screenShake ? 'On' : 'Off'}</button></span></div>
        <div class="row"><div><b>Hit-stop and flash</b></div><span><button class="btn small ${st.hitStop ? 'on' : ''}" data-tog="hitStop" type="button">${st.hitStop ? 'On' : 'Off'}</button></span></div>
        <div class="row"><div><b>Readable text</b><div class="c-text">A larger, plainer face for body text.</div></div><span><button class="btn small ${st.readableText ? 'on' : ''}" data-tog="readableText" type="button">${st.readableText ? 'On' : 'Off'}</button></span></div>
        <div class="row"><div><b>Copy debug replay</b><div class="c-text">Copies the current or last fight, for bug reports.</div></div><span><button class="btn small" data-act="copydebug" type="button">Copy</button></span></div>
        <div class="row"><div><b>Unlock everything (temporary)</b><div class="c-text">Testing aid: every character, move, card and upgrade. Will be removed.</div></div><span><button class="btn small" data-act="unlockall" type="button">Unlock</button></span></div>
        <div class="row"><div><b>Credits</b></div><span><button class="btn small" data-act="credits" type="button">Open</button></span></div>
        <div class="row"><div><b>Save file</b></div><span><button class="btn small" data-act="export" type="button">Export</button><button class="btn small" data-act="import" type="button">Import</button><button class="btn small" data-act="delete" type="button">${confirmDelete === 0 ? 'Delete' : confirmDelete === 1 ? 'Really delete?' : 'Delete'}</button></span></div>
        <input type="file" accept="application/json,.json" data-file hidden>`;
    }
    return '';
  }

  /** The Heat selector, shown after the first full victory (spec 18.5). */
  function heatUi() {
    const m = meta();
    if (!(m.stats.wins >= 1 || (m.intro && m.intro.all)) || hasRunInProgress()) return '';
    const h = m.heatChoice || 0;
    const best = (m.bestHeat || {})[M.classOf(m)];
    return `<div class="heat-box window"><b>Heat ${h}</b> <button class="btn small" data-heat="-1" type="button">&minus;</button><button class="btn small" data-heat="1" type="button">+</button><div class="c-text">${h ? esc(HEAT_LEVELS[h - 1].text) + ` Embers +${h * 10}%.` : 'No extra challenge.'}${best !== undefined ? ` Best cleared: ${best}.` : ''}</div></div>`;
  }

  function draw() {
    const e = meta().embers;
    const title = open === 'settings' ? 'Settings' : open ? BUILDINGS[open].name : '';
    const blurb = open && open !== 'settings' ? BUILDINGS[open].blurb : '';
    const resume = hasRunInProgress();
    el.innerHTML = `${hotHtml()}
      <div class="hearth-top window"><span class="embers" title="Embers are earned in runs and spent here on permanent upgrades.">Embers: <b>${e}</b> <small>(spend them on upgrades)</small></span><span class="hover">${hover ? BUILDINGS[hover].name : 'The Hearth'}</span>
        <span><button class="btn small" data-act="settings" type="button">Settings</button>${opened() ? '<button class="btn small" data-act="daily" type="button">Daily</button><button class="btn small" data-act="versus" type="button">Versus</button><button class="btn small" data-act="replays" type="button">Replays</button><button class="btn small" data-act="practice" type="button">Practice</button>' : ''}</span></div>
      ${opened() ? tipHtml('hearth') : '<div class="hearth-msg window">Welcome. Begin a run: fight, pick up a new move after each win, and bank Embers. Finish one run and the Hearth opens its doors.</div>'}
      ${msg ? `<div class="hearth-msg window">${esc(msg)}</div>` : ''}
      <div class="hearth-gate">${heatUi()}<button class="btn big" data-act="${resume ? 'continue' : 'begin'}" type="button">${resume ? 'Continue run' : 'Begin a Run'}</button>${resume ? '<button class="btn" data-act="begin" type="button">Abandon and begin anew</button>' : ''}</div>
      ${open ? `<div class="hearth-panel panel-box window"><div class="row head"><h2>${title}</h2><button class="btn small" data-act="close" type="button">Close</button></div><p class="c-text">${esc(blurb)}</p><div class="body">${panel()}</div></div>` : ''}`;
  }
  draw();
  bindTips(el);

  el.addEventListener('mouseover', (ev) => {
    const b = /** @type {HTMLElement} */ (ev.target).closest('.bld');
    const h = b ? /** @type {HTMLElement} */ (b).dataset.b || '' : '';
    if (h !== hover) { hover = h; const t = el.querySelector('.hover'); if (t) t.textContent = h ? BUILDINGS[h].name : 'The Hearth'; }
  });
  el.addEventListener('input', (ev) => {
    const t = /** @type {HTMLInputElement} */ (ev.target);
    if (t.hasAttribute('data-vol')) { app.save.settings.volume = Number(t.value); app.persist(); }
  });
  el.addEventListener('change', async (ev) => {
    const t = /** @type {HTMLInputElement} */ (ev.target);
    if (!t.hasAttribute('data-file') || !t.files || !t.files[0]) return;
    const r = deserialize(await t.files[0].text());
    msg = r.ok ? 'Save imported.' : `Import failed: ${r.error}.`;
    if (r.ok) app.replace(r.save);
    draw();
  });
  el.addEventListener('click', (ev) => {
    const t = /** @type {HTMLElement} */ (ev.target).closest('button');
    if (!t) return;
    const ds = t.dataset;
    msg = '';
    if (ds.heat) { const m = meta(); m.heatChoice = Math.max(0, Math.min(HEAT_MAX, (m.heatChoice || 0) + Number(ds.heat))); app.persist(); draw(); return; }
    if (ds.b) { open = open === ds.b ? null : ds.b; confirmDelete = 0; }
    else if (ds.buy) { M.buyUpgrade(meta(), ds.buy); app.persist(); }
    else if (ds.char) { M.buyCharacter(meta(), ds.char); app.persist(); }
    else if (ds.play) { M.selectCharacter(meta(), ds.play); app.persist(); }
    else if (ds.deck) { M.chooseDeck(meta(), ds.deck); app.persist(); }
    else if (ds.card) { M.buyCard(meta(), ds.card); app.persist(); }
    else if (ds.form) { M.buyForm(meta(), ds.form); app.persist(); }
    else if (ds.unlock) { M.unlockMove(meta(), ds.unlock); app.persist(); }
    else if (ds.slot) {
      const cur = [...M.startingLoadout(meta())];
      const at = cur.indexOf(ds.slot);
      if (at >= 0) cur.splice(at, 1); else cur.push(ds.slot);
      if (!M.setStartLoadout(meta(), cur)) msg = 'A loadout needs at least one move, and no more than your slots allow.';
      app.persist();
    }
    else if (ds.tog) { const st = /** @type {any} */ (app.save.settings); st[ds.tog] = !st[ds.tog]; app.persist(); applySettings(); }
    else if (ds.act === 'credits') { router.show('credits'); return; }
    else if (ds.speed) { app.save.settings.animSpeed = Number(ds.speed); app.persist(); }
    else if (ds.rm) { app.save.settings.reduceMotion = /** @type {any} */ (ds.rm); app.persist(); }
    else if (ds.act === 'close') open = null;
    else if (ds.act === 'settings') { open = open === 'settings' ? null : 'settings'; confirmDelete = 0; }
    else if (ds.act === 'unlockall') { M.unlockEverything(meta()); app.persist(); msg = 'Everything unlocked.'; }
    else if (ds.act === 'daily') { router.show('daily'); return; }
    else if (ds.act === 'versus') { router.show('versus'); return; }
    else if (ds.act === 'replays') { router.show('replays'); return; }
    else if (ds.act === 'copydebug') { copyDebug(); return; }
    else if (ds.act === 'practice') { router.show('menu'); return; }
    else if (ds.act === 'resetkit') { M.resetKit(meta()); app.persist(); }
    else if (ds.act === 'begin') { startRun(router, `${Date.now()}`, { heat: meta().heatChoice || 0 }); return; }
    else if (ds.act === 'continue') { resumeRun(router); return; }
    else if (ds.act === 'export') {
      const url = URL.createObjectURL(new Blob([serialize(app.save)], { type: 'application/json' }));
      const a = document.createElement('a'); a.href = url; a.download = 'stick-and-poke-save.json'; a.click(); URL.revokeObjectURL(url);
    }
    else if (ds.act === 'import') { /** @type {HTMLInputElement} */ (el.querySelector('[data-file]')).click(); return; }
    else if (ds.act === 'delete') {
      confirmDelete += 1;
      if (confirmDelete >= 2) { app.wipe(); confirmDelete = 0; open = null; msg = 'Save deleted.'; }
    }
    draw();
  });
  void CHARMS;
  return { el };
}
