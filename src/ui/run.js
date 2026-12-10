// @ts-check
// The run screens (spec 7): map, rewards, shop, events, rest with the loadout editor, treasure and the end of the run.
// All rules live in src/core/run.js; this file only draws them and forwards clicks.
import * as R from '../core/run.js';
import { battleResult } from '../core/turn.js';
import { playerMove } from '../core/moves.js';
import { contentById, ACHIEVEMENTS } from '../data/moves.contestant.js';
const FIGHTER_MOVES = new Proxy({}, { get: (_, id) => playerMove(/** @type {string} */ (id)) });
import { CHARMS } from '../data/charms.js';
import { EVENTS } from '../data/events.js';
import { ENEMIES } from '../data/enemies.act1.js';
import { app } from './app.js';
import { bankRun } from '../core/meta.js';

/** @type {R.Run|null} */
let run = null;

/** The current run (for browser checks). */
export const currentRun = () => run;

/** Begin a new run. @param {import('./router.js').Router} router @param {string|number} seed */
export function startRun(router, seed, opts = {}) {
  run = R.createRun(seed, app.save.meta, opts);
  sync();
  router.show(run.current ? 'node' : 'map');
}

/** Start (or practise) the Daily Challenge for a UTC date: fixed seed, base stats, one Heat modifier. @param {import('./router.js').Router} router @param {string} date @param {boolean} practice */
export function startDaily(router, date, practice) {
  const cfg = dailyConfig(date);
  run = R.createRun(cfg.seed, dailyMeta(cfg.character), { heatLevels: [cfg.modifier], daily: { date, modifier: cfg.modifier, practice } });
  sync();
  router.show(run.current ? 'node' : 'map');
}

/** Put the run into the save (the run is saved after every step; the battle at every decision point). */
function sync() {
  if (!run) return;
  if (run.over) { if (run.daily) finishDaily(app.save.meta, run); else bankRun(app.save.meta, run); app.save.run = null; } else app.save.run = run;
  app.persist();
}

/** Is there a saved run to resume? */
export const hasRunInProgress = () => !!(app.save.run && !app.save.run.over);

/** Resume the saved run exactly where it was: in the battle, at a node, or on the map. @param {import('./router.js').Router} router */
export function resumeRun(router) {
  run = app.save.run;
  if (!run) { router.show('hearth'); return; }
  if (run.current && run.current.stage === 'battle') fight(router);
  else router.show(run.current ? 'node' : 'map');
}

const NODE_LABEL = { forge: 'Forge Altar', fight: 'Fight', elite: 'Elite / Rival', event: 'Event', shop: 'Shop', rest: 'Rest', treasure: 'Treasure', boss: 'Boss' };
const NODE_GLYPH = { forge: '⚒', fight: '⚔', elite: '☠', event: '?', shop: '$', rest: '♨', treasure: '✦', boss: '♛' };
const RARITY_CLASS = { common: 'r-common', uncommon: 'r-uncommon', rare: 'r-rare' };

/** @param {string} s */
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] || c));

/** A move card: name, cost, frame data and text. @param {string} id @param {number} [level] @param {string} [extra] */
function moveCard(id, level = 0, extra = '') {
  const m = FIGHTER_MOVES[id];
  const h = m.hit;
  const stats = `${m.startup}/${m.active}/${m.recovery}${h ? ` &middot; ${h.damage} dmg &middot; ${h.height}` : ''}`;
  return `<div class="card ${RARITY_CLASS[m.rarity]}"><div class="c-name">${m.name}${'+'.repeat(level)}</div><div class="c-line">${m.rarity} &middot; cost ${m.cost}</div><div class="c-line">${stats}</div><div class="c-text">${esc(m.text)}</div>${extra}</div>`;
}

/** @param {string} id @param {string} [extra] */
function charmCard(id, extra = '') {
  const c = CHARMS[id];
  return `<div class="card ${RARITY_CLASS[c.rarity]}"><div class="c-name">${c.name}</div><div class="c-line">charm &middot; ${c.rarity}</div><div class="c-text">${esc(c.text)}</div>${extra}</div>`;
}

/** @param {R.Run} r */
function topBar(r) {
  const charms = r.charms.map((id) => `<span class="chip" title="${esc(CHARMS[id].text)}">${CHARMS[id].name}</span>`).join('');
  return `<div class="run-top window"><span>HP ${r.hp}/${R.maxHp(r)}</span><span>Gold ${r.gold}</span>${r.heat ? `<span title="Heat makes the run harder and pays more Embers">Heat ${r.heat}</span>` : ''}<span class="chips-row">${charms || 'No charms yet'}</span></div>`;
}

/** @type {import('./router.js').ScreenFactory} */
import { tipHtml, bindTips } from './guide.js';
import { EPILOGUE } from '../data/rival.js';
import { fuseDef } from '../core/fusion.js';
import { RIVAL_EMBERS, CONFUSED_TEXT } from '../core/rival.js';
import { finishDaily, dailyConfig, dailyMeta, resultOf, shareText } from '../core/daily.js';
import { runPrice } from '../core/heat.js';
import { STAGES } from '../data/stages.js';

/** A short note on what a stage changes. @param {string} id */
const stageNote = (id) => { const d = STAGES[id]; const bits = []; if (d.edges.left === 'cliff' || d.edges.right === 'cliff') bits.push('cliff: knockback can ring you out'); if (d.edges.left === 'breakable' || d.edges.right === 'breakable') bits.push('breakable wall'); if (d.pits.length) bits.push('pits'); if (d.width < 12) bits.push('narrow'); return bits.length ? ` (${bits.join(', ')})` : ''; };
export function createMap(router) {
  const r = /** @type {R.Run} */ (run);
  const el = document.createElement('div');
  el.className = 'run-screen map-screen';
  const avail = new Set(R.availableNodes(r).map((n) => n.id));
  const rows = r.map.floors;
  const pos = (/** @type {R.MapNode} */ n) => ({ x: ((n.index + 1) / (rows[n.floor - 1].length + 1)) * 100, y: 100 - (n.floor / (rows.length + 1)) * 100 });
  const lines = rows.flat().flatMap((n) => n.next.map((id) => {
    const a = pos(n), b = pos(/** @type {R.MapNode} */ (R.nodeById(r, id)));
    return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" />`;
  })).join('');
  const nodes = rows.flat().map((n) => {
    const p = pos(n);
    const here = r.nodeId === n.id;
    return `<button class="mnode t-${n.type} ${avail.has(n.id) ? 'avail' : ''} ${here ? 'here' : ''}" data-id="${n.id}" style="left:${p.x}%;top:${p.y}%" title="${n.rival ? 'Rival: Ser Vale' : NODE_LABEL[n.type]}${n.stage && STAGES[n.stage] ? ' on ' + STAGES[n.stage].name + stageNote(n.stage) : ''}" ${avail.has(n.id) ? '' : 'disabled'}>${n.rival ? '♜' : NODE_GLYPH[n.type]}${n.stage && STAGES[n.stage] ? `<i class="sg" aria-hidden="true">${STAGES[n.stage].glyph}</i>` : ''}</button>`;
  }).join('');
  el.innerHTML = `${topBar(r)}${tipHtml('map')}<div class="map-title">Act ${r.act || 1}: ${R.actOf(r).name}${r.actCleared ? ` (Act ${r.actCleared} cleared: the way on opens)` : ''}</div>
    <div class="map-paper"><svg viewBox="0 0 100 100" preserveAspectRatio="none" class="map-lines">${lines}</svg>${nodes}</div>
    <div class="map-legend"><span><b class="lg">♜</b> Rival (optional)</span>${Object.entries(NODE_LABEL).map(([t, l]) => `<span><b class="lg t-${t}">${NODE_GLYPH[/** @type {'fight'} */ (t)]}</b> ${l}</span>`).join('')}</div>
    <button class="btn small abandon" type="button">Abandon run</button>`;
  el.addEventListener('click', (e) => {
    const t = /** @type {HTMLElement} */ (e.target);
    const b = t.closest('.mnode');
    if (b && /** @type {HTMLButtonElement} */ (b).dataset.id && !(/** @type {HTMLButtonElement} */ (b).disabled)) {
      const cur = R.enterNode(r, /** @type {string} */ (/** @type {HTMLElement} */ (b).dataset.id));
      if (cur.stage === 'battle') fight(router); else router.show('node');
    } else if (t.closest('.abandon')) { R.abandon(r); sync(); router.show('runEnd'); }
  });
  return { el };
}

/** Start the battle for the current node. @param {import('./router.js').Router} router */
function fight(router) {
  const r = /** @type {R.Run} */ (run);
  const c = /** @type {any} */ (r.current);
  if (c && c.data && c.data.rival && !c.data.introDone && !r.battle) { router.show('rivalIntro'); return; }
  router.show('battle', {
    setup: R.battleSetup(r),
    resume: r.battle || null,
    onDecision: (/** @type {any} */ state) => { if (!state.result) { r.battle = state; app.save.run = r; app.persist(); } },
    onEnd: (/** @type {any} */ state, /** @type {Record<string, number>} */ used = {}) => {
      const res = battleResult(state);
      const mu = (r.moveUse ||= {});
      for (const [k, v] of Object.entries(used)) mu[k] = (mu[k] || 0) + v;
      const feared = !!(r.rival && r.rival.studied && r.rival.studied.some((id) => used[id]));
      r.battle = null;
      R.finishBattle(r, { won: !!res && res.won, hpLeft: res ? res.hpLeft : 0, achieved: state.achieved || [], usedFeared: feared, damageTaken: state.stats ? state.stats.damageTaken : 0, turns: state.turn || 0 });
      sync();
      if (r.over) router.show('runEnd'); else router.show('node');
    },
  });
}

/** The card before the rival fight: who he is and what he studied. @type {import('./router.js').ScreenFactory} */
export function createRivalIntro(router) {
  const r = /** @type {R.Run} */ (run);
  const cur = /** @type {any} */ (r.current);
  const el = document.createElement('div');
  el.className = 'run-screen node-screen';
  bindTips(el);
  const names = (cur.data.rivalDef.moves || []).filter((/** @type {any} */ m) => FIGHTER_MOVES[m.id]).map((/** @type {any} */ m) => m.name);
  el.innerHTML = `${tipHtml('rival')}<div class="panel-box window"><h2>${esc(cur.data.rivalDef.name)}</h2><p class="c-text">Rival, level ${cur.data.rivalDef.hp ? (r.rival ? r.rival.level : 1) : 1}</p>
    <p><i>"${esc(cur.data.line)}"</i></p>
    <p>He's been studying you: <b>${esc(names.join(', ') || 'nothing yet')}</b>.</p>
    ${r.rival && r.rival.confused ? `<p class="c-text">${esc(CONFUSED_TEXT)}</p>` : ''}
    <p class="c-text">Beating him gives elite rewards and ${RIVAL_EMBERS} Embers. His moves are telegraphed like any enemy's.</p>
    <button class="btn big" type="button" data-act="go">Fight him</button></div>`;
  el.addEventListener('click', (e) => { if (/** @type {HTMLElement} */ (e.target).closest('[data-act=go]')) { cur.data.introDone = true; sync(); fight(router); } });
  return { el };
}

/** Leave the node and go back to the map, or to the end screen. @param {import('./router.js').Router} router */
function leave(router) {
  const r = /** @type {R.Run} */ (run);
  R.leaveNode(r);
  sync();
  router.show(r.over ? 'runEnd' : 'map');
}

/** The screen for whatever is happening at the current node. @type {import('./router.js').ScreenFactory} */
export function createNode(router) {
  const r = /** @type {R.Run} */ (run);
  const cur = /** @type {NonNullable<R.Run['current']>} */ (r.current);
  const el = document.createElement('div');
  el.className = 'run-screen node-screen';
  /** @type {null|'upgrade'|'forget'|'retrain'|'svc-upgrade'|'svc-forget'|'fuse-base'|'fuse-donor'|'fuse-confirm'} */
  let picking = null;
  let fuseBase = '';
  let fuseDonor = '';
  const redraw = () => { el.innerHTML = body(); };
  bindTips(el);
  const tipFor = () => (cur.stage === 'reward' ? 'reward' : cur.type === 'forge' ? 'forge' : cur.type === 'shop' ? 'shop' : cur.type === 'rest' ? 'rest' : cur.type === 'event' ? 'event' : '');

  /** A list of owned moves to choose from for an upgrade or a forget. @param {string[]} ids @param {string} verb */
  const chooser = (ids, verb) => `<div class="cards">${ids.map((id) => moveCard(id, r.upgrades[id] || 0, `<button class="btn small" data-pick="${id}" type="button">${verb}</button>`)).join('')}</div>
    <button class="btn small" data-act="cancel" type="button">Cancel</button>`;

  function loadoutEditor() {
    const slots = R.setLoadout; void slots;
    if (r.classId === 'duelist') return `<h3>Deck (${r.deck ? r.deck.length : 0} cards, at least 15)</h3><div class="c-text">${esc(Object.entries((r.deck || []).reduce((/** @type {any} */ a, /** @type {string} */ c) => { a[c] = (a[c] || 0) + 1; return a; }, {})).map(([c, n]) => `${/** @type {any} */ (playerMove(c)).name}${/** @type {number} */ (n) > 1 ? ` x${n}` : ''}`).join(', '))}</div>`;
    return `<h3>Moves you carry into fights (${r.loadout.length} of 8)</h3><p class="c-text">Click a move to add it or take it out. Only carried moves appear in the move bar.</p><div class="cards small">${r.collection.map((id) => {
      const on = r.loadout.includes(id);
      return `<button class="card mini ${on ? 'on' : ''} ${RARITY_CLASS[FIGHTER_MOVES[id].rarity]}" data-load="${id}" type="button"><span class="c-name">${FIGHTER_MOVES[id].name}${'+'.repeat(r.upgrades[id] || 0)}</span><span class="c-line">${on ? 'in loadout' : 'in collection'}</span></button>`;
    }).join('')}</div>`;
  }

  function body() {
    const ach = (r.newAchievements || []).map((id) => `<div class="banner">ACHIEVEMENT: ${/** @type {any} */ (ACHIEVEMENTS)[id].name} (+${/** @type {any} */ (ACHIEVEMENTS)[id].gold} gold)</div>`).join('');
    const bar = topBar(r) + ach + (picking ? '' : tipHtml(tipFor()));
    if (cur.stage === 'reward') return bar + rewardBody();
    if (cur.stage === 'done') return `${bar}<div class="panel-box window"><h2>Victory</h2><button class="btn" data-act="leave" type="button">Continue</button></div>`;
    if (cur.type === 'shop') return bar + shopBody();
    if (cur.type === 'rest') return bar + restBody();
    if (cur.type === 'forge') return bar + forgeBody();
    if (cur.type === 'event') return bar + eventBody();
    return bar;
  }

  /** The fusion picker: base, then donor, then the full card before you confirm. @param {string} confirmLabel */
  function fuseBody(confirmLabel) {
    if (picking === 'fuse-base') return `<div class="panel-box window"><h2>Fuse: pick the base move</h2><p class="c-text">The base keeps its shape. It gains one trait from the donor. Both moves are used up.</p>${chooser(R.fuseBases(r), 'Base')}</div>`;
    if (picking === 'fuse-donor') return `<div class="panel-box window"><h2>Fuse: pick the donor</h2><p class="c-text">Only moves that can give this base a trait are shown.</p>${R.fuseDonors(r, fuseBase).length ? chooser(R.fuseDonors(r, fuseBase), 'Donor') : '<p>No move in your kit can donate to this base.</p><button class="btn small" data-act="cancel" type="button">Back</button>'}</div>`;
    const f = fuseDef(FIGHTER_MOVES[fuseBase], FIGHTER_MOVES[fuseDonor]);
    return `<div class="panel-box window"><h2>Result</h2><div class="fuse-preview">${moveCard(f.id, Math.max(r.upgrades[fuseBase] || 0, r.upgrades[fuseDonor] || 0))}</div><p class="c-text">Costs 1 more stamina and starts 1 tick slower than ${esc(FIGHTER_MOVES[fuseBase].name)}. ${esc(FIGHTER_MOVES[fuseBase].name)} and ${esc(FIGHTER_MOVES[fuseDonor].name)} are used up.</p><button class="btn big" data-act="fuse-go" type="button">${confirmLabel}</button> <button class="btn small" data-act="cancel" type="button">Cancel</button></div>`;
  }

  function forgeBody() {
    const d = cur.data;
    if (picking && picking.startsWith('fuse')) return fuseBody('Fuse them');
    return `<div class="panel-box window"><h2>The Forge Altar</h2><p>An old altar hums. It can fuse two of your moves into one stronger, slower, costlier hybrid, once, for free.</p>${d.cards ? '<p class="c-text">Cards will not take the heat. The altar has nothing for you.</p>' : d.used ? '<p>The altar is cold now.</p>' : R.fuseBases(r).length ? '<button class="btn big" data-act="fuse" type="button">Fuse two moves</button>' : '<p>You carry nothing it can work with.</p>'}<button class="btn" data-act="leave" type="button">Leave</button></div>`;
  }

  function rewardBody() {
    const d = cur.data;
    if (picking === 'upgrade') return `<div class="panel-box window"><h2>Upgrade which move?</h2>${chooser(R.upgradable(r), 'Upgrade')}</div>`;
    const parts = [];
    const title = { fight: 'Victory', elite: 'Elite defeated', boss: 'The Warden falls', treasure: 'A hidden treasure' }[/** @type {'fight'} */ (cur.type)] || 'Reward';
    parts.push(`<h2>${d.rival ? 'Ser Vale yields' : title}</h2>`);
    if (d.after) parts.push(`<p><i>"${esc(d.after)}"</i></p>`);
    if (d.settled) parts.push(`<div class="panel-box"><h3>Rivalry Settled</h3>${EPILOGUE.map((l) => `<p>${esc(l)}</p>`).join('')}<p><b>Vale's Gambit is now yours in every run.</b></p></div>`);
    if (d.gold) parts.push(`<p>+${d.gold} gold. ${cur.type === 'boss' ? '' : ''}</p>`);
    if (cur.type === 'boss') parts.push(`<p>You are healed by half your max HP.</p>`);
    if (d.charms && d.charms.length) {
      parts.push(`<h3>${d.charmPicked ? 'Charm taken' : 'Pick a charm (a passive bonus for the rest of the run)'}</h3><div class="cards">${d.charms.map((/** @type {string} */ id) => charmCard(id, d.charmPicked ? '' : `<button class="btn small" data-claim="charm:${id}" type="button">Take</button>`)).join('')}</div>`);
    }
    if (d.moves && d.moves.length) {
      parts.push(`<h3>${d.movePicked ? 'Move added to your kit' : 'Pick one new move to add to your kit'}</h3><div class="cards">${d.moves.map((/** @type {string} */ id) => moveCard(id, 0, d.movePicked ? '' : `<button class="btn small" data-claim="move:${id}" type="button">Add</button>`)).join('')}</div>`);
      if (cur.type === 'fight' && !d.movePicked) {
        parts.push(`<div class="alt-row"><button class="btn small" data-act="upgrade" type="button" ${R.upgradable(r).length ? '' : 'disabled'}>Upgrade a move instead</button><button class="btn small" data-claim="gold:" type="button">+10 gold instead</button></div>`);
      }
    }
    parts.push(`<button class="btn" data-act="leave" type="button">Continue</button>`);
    return `<div class="panel-box window">${parts.join('')}</div>`;
  }

  function shopBody() {
    const d = cur.data;
    if (picking === 'svc-upgrade') return `<div class="panel-box window"><h2>Upgrade which move? (${runPrice(r, 60)} gold)</h2>${chooser(R.upgradable(r), 'Upgrade')}</div>`;
    if (picking && picking.startsWith('fuse')) return fuseBody('Fuse them (80 gold)');
    if (picking === 'svc-forget') return `<div class="panel-box window"><h2>Forget which move? (${runPrice(r, 50)} gold)</h2>${chooser(r.collection, 'Forget')}</div>`;
    const item = (/** @type {'move'|'charm'|'offer'} */ kind, /** @type {any} */ it) => {
      const btn = it.sold ? '<span class="sold">Sold</span>' : `<button class="btn small" data-buy="${kind}:${it.id}" type="button" ${r.gold >= it.price ? '' : 'disabled'}>Buy ${it.price}</button>`;
      if (kind === 'offer') { const c = contentById(it.id); return `<div class="card"><span class="c-name">${c.name}</span><span class="c-text">${c.kind === 'weapon' ? 'A temporary weapon move for the next fight.' : c.kind === 'potion' ? 'Heals at the start of the next fight.' : c.kind === 'firecrackers' ? 'Damages the foe at the start of the next fight.' : 'Drops a bomb on the foe at the start of the next fight.'}</span>${btn}</div>`; }
      return kind === 'move' ? moveCard(it.id, 0, btn) : charmCard(it.id, btn);
    };
    const svc = (/** @type {string} */ label, /** @type {number} */ price, /** @type {boolean} */ sold, /** @type {string} */ act) => `<button class="btn small" data-svc="${act}" type="button" ${sold || r.gold < price ? 'disabled' : ''}>${label} (${price})${sold ? ' sold' : ''}</button>`;
    if (d.pack) return `<div class="panel-box window"><h2>Booster Pack: keep ${2 - d.pack.kept} more</h2><div class="cards">${d.pack.cards.map((/** @type {string} */ id) => moveCard(id, 0, `<button class="btn small" data-pack="${id}" type="button">Keep</button>`)).join('')}</div></div>`;
    return `<div class="panel-box window"><h2>The Shop</h2><p class="c-text">Everything here costs gold. Buy what helps and leave when you are done; nothing is required.</p><h3>${r.classId === 'duelist' ? 'Cards for sale' : 'Moves for sale (added to your kit)'}</h3><div class="cards">${d.moves.map((/** @type {any} */ m) => item('move', m)).join('')}</div>
      <h3>Charms (passive bonuses)</h3><div class="cards">${d.charms.map((/** @type {any} */ c) => item('charm', c)).join('')}</div>
      ${(d.offers || []).length ? `<h3>Sponsor Offers</h3><div class="cards">${d.offers.map((/** @type {any} */ o) => item('offer', o)).join('')}</div>` : ''}
      <h3>Services</h3><div class="alt-row">${r.classId === 'duelist' ? svc('Booster Pack (keep 2 of 5)', runPrice(r, 60), !!d.packSold, 'pack') : svc('Upgrade a move', runPrice(r, 60), d.upgradeSold, 'upgrade')}${r.classId === 'duelist' ? '' : svc('Fuse two moves', runPrice(r, 80), !!d.fuseSold, 'fuse')}${svc('Heal 8 HP', runPrice(r, 30), d.healSold, 'heal')}${svc(r.classId === 'duelist' ? 'Remove a card' : 'Remove a move from your kit', runPrice(r, 50), d.forgetSold, 'forget')}</div>
      ${loadoutEditor()}<button class="btn" data-act="leave" type="button">Leave the shop</button></div>`;
  }

  function restBody() {
    const d = cur.data;
    if (picking === 'upgrade') return `<div class="panel-box window"><h2>Upgrade which move?</h2>${chooser(R.upgradable(r), 'Upgrade')}</div>`;
    if (picking === 'retrain') return `<div class="panel-box window"><h2>Drop which move for good?</h2>${chooser(r.collection, 'Drop')}</div>`;
    return `<div class="panel-box window"><h2>A Quiet Fire: rest here</h2>
      ${d.used ? '<p>You have rested.</p>' : `<p>Choose one (you can only do one):</p><div class="alt-row"><button class="btn small" data-act="heal" type="button">Heal ${Math.ceil(R.maxHp(r) * 0.3)} HP</button><button class="btn small" data-act="upgrade" type="button" ${R.upgradable(r).length ? '' : 'disabled'}>Upgrade a move</button><button class="btn small" data-act="retrain" type="button" ${r.collection.length > 4 ? '' : 'disabled'}>Retrain (drop a move)</button></div>`}
      ${loadoutEditor()}<button class="btn" data-act="leave" type="button">Leave</button></div>`;
  }

  function eventBody() {
    const ev = /** @type {import('../data/events.js').GameEvent} */ (EVENTS.find((e) => e.id === cur.data.event));
    if (cur.data.result !== null) return `<div class="panel-box window"><h2>${ev.title}</h2><p>${esc(cur.data.result)}</p><button class="btn" data-act="leave" type="button">Continue</button></div>`;
    return `<div class="panel-box window"><h2>${ev.title}</h2><p>${esc(ev.text)}</p><div class="choices">${ev.choices.map((c, i) => `<button class="btn" data-choice="${i}" type="button" ${R.canChoose(r, c) ? '' : 'disabled'}>${esc(c.label)}</button>`).join('')}</div></div>`;
  }

  redraw();
  sync();
  el.addEventListener('click', (e) => {
    const t = /** @type {HTMLElement} */ (e.target).closest('button');
    if (!t) return;
    const ds = t.dataset;
    if (ds.claim) {
      const [kind, id] = ds.claim.split(':');
      R.claim(r, /** @type {any} */ (kind), id || undefined);
    } else if (ds.act === 'leave') { leave(router); return; }
    else if (ds.act === 'cancel') picking = null;
    else if (ds.act === 'fuse' || ds.svc === 'fuse') { picking = 'fuse-base'; }
    else if (ds.act === 'fuse-go') { if (cur.type === 'forge') R.forgeFuse(r, fuseBase, fuseDonor); else R.buyService(r, 'fuse', `${fuseBase}|${fuseDonor}`); picking = null; }
    else if (ds.act === 'upgrade') picking = 'upgrade';
    else if (ds.act === 'retrain') picking = 'retrain';
    else if (ds.act === 'heal') R.rest(r, 'heal');
    else if (ds.load) {
      const id = ds.load;
      const next = r.loadout.includes(id) ? r.loadout.filter((m) => m !== id) : [...r.loadout, id];
      R.setLoadout(r, next);
    } else if (ds.pick && picking === 'fuse-base') { fuseBase = ds.pick; picking = R.fuseDonors(r, fuseBase).length ? 'fuse-donor' : 'fuse-donor';
    } else if (ds.pick && picking === 'fuse-donor') { fuseDonor = ds.pick; picking = 'fuse-confirm';
    } else if (ds.pick) {
      const id = ds.pick;
      if (cur.type === 'shop') { R.buyService(r, picking === 'svc-upgrade' ? 'upgrade' : 'forget', id); picking = null; }
      else if (cur.type === 'rest') { R.rest(r, picking === 'retrain' ? 'retrain' : 'upgrade', id); picking = null; }
      else { R.claim(r, 'upgrade', id); picking = null; }
    } else if (ds.buy) {
      const [kind, id] = ds.buy.split(':');
      R.buy(r, /** @type {any} */ (kind), id);
    } else if (ds.pack) {
      R.packPick(r, ds.pack);
    } else if (ds.svc) {
      if (ds.svc === 'heal') R.buyService(r, 'heal'); else if (ds.svc === 'pack') R.buyPack(r); else picking = ds.svc === 'upgrade' ? 'svc-upgrade' : 'svc-forget';
    } else if (ds.choice !== undefined) {
      const out = R.chooseEvent(r, Number(ds.choice));
      if (out && out.fight) { sync(); fight(router); return; }
    }
    sync();
    redraw();
  });
  return { el };
}

/** @type {import('./router.js').ScreenFactory} */
export function createRunEnd(router) {
  const r = /** @type {R.Run} */ (run);
  const el = document.createElement('div');
  el.className = 'run-screen node-screen';
  const won = !!(r.over && r.over.won);
  el.innerHTML = `<div class="panel-box window"><h2 class="${won ? 'win' : 'lose'}">${won ? 'THE EMBER WYRM FALLS' : 'YOU FELL'}</h2>
    <p>${won ? 'The mountain goes quiet. For the first time in an age, the way out is open.' : 'The road keeps what it takes.'}</p>
    <ul class="stats">${R.summary(r).map((l) => `<li>${l}</li>`).join('')}</ul>
    <p>Embers banked: ${r.over ? r.over.embers : 0} (plus any first-kill bonuses). Total: ${app.save.meta.embers}.</p>
    ${r.daily ? `<pre class="share">${esc(shareText(resultOf(r)))}</pre><button class="btn" data-act="share" type="button">Copy result</button>${r.daily.practice ? '<p class="c-text">Practice run: it does not count for today.</p>' : ''}` : ''}
    <button class="btn" data-act="again" type="button">New run</button><button class="btn" data-act="menu" type="button">Back to the Hearth</button></div>`;
  el.addEventListener('click', (e) => {
    const t = /** @type {HTMLElement} */ (e.target).closest('button');
    if (!t) return;
    if (t.dataset.act === 'share') { try { navigator.clipboard.writeText(shareText(resultOf(r))); t.textContent = 'Copied'; } catch { /* no clipboard */ } }
    else if (t.dataset.act === 'again') startRun(router, `${Date.now()}`);
    else if (t.dataset.act === 'menu') router.show('hearth');
  });
  return { el };
}
