// @ts-check
// The tick timeline strip (spec 5.3): one row per fighter, one column per tick, scrubbable.

const LABEL = { startup: 'startup', active: 'active', recovery: 'recovery', hit: 'hitstun', block: 'blockstun', knockdown: 'knockdown', guardbreak: 'guard break', parried: 'parried', whiff: 'whiff stun', idle: 'free' };
const ICON = { hit: 'H', block: 'B', parry: 'P', armor: 'A', wallSplat: 'W', tech: 'T', guardBreak: 'G', ko: 'K' };

/**
 * Build the timeline for a list of frames. Returns its element and a function to mark the scrubbed column.
 * @param {{frames: any[], haltReason?: string, startTick?: number}} run
 * @param {string[]} names row labels [player, enemy]
 * @param {(index: number) => void} onScrub
 */
export function buildTimeline(run, names, onScrub) {
  const el = document.createElement('div');
  el.className = 'timeline';
  const n = run.frames.length;
  el.style.setProperty('--cols', String(Math.max(n, 1)));
  if (n === 0) {
    el.innerHTML = '<div class="tl-empty">Hover a move to see its timeline.</div>';
    return { el, mark() {} };
  }
  let html = '<div class="tl-row tl-head"><span class="tl-name">tick</span>';
  for (let i = 0; i < n; i++) html += `<span class="tl-cell tl-num" data-i="${i}">${run.frames[i].tick - (run.startTick || 0)}</span>`;
  html += '</div>';
  for (let r = 0; r < 2; r++) {
    html += `<div class="tl-row"><span class="tl-name">${names[r]}</span>`;
    for (let i = 0; i < n; i++) {
      const fr = run.frames[i];
      const ph = fr.fighters[r].tickPhase || 'idle';
      const id = r === 0 ? 'player' : 'enemy';
      const ev = fr.events.filter((/** @type {any} */ e) => (e.type === 'hit' || e.type === 'armor' || e.type === 'block' || e.type === 'parry' || e.type === 'guardBreak' ? e.defender === id || e.type === 'parry' : true) && (e.defender === id || e.attacker === id));
      const icon = ev.map((/** @type {any} */ e) => /** @type {any} */ (ICON)[e.type] || '').join('');
      html += `<span class="tl-cell ph-${ph}" data-i="${i}" title="${/** @type {any} */ (LABEL)[ph] || ph}">${icon}</span>`;
    }
    html += '</div>';
  }
  if (run.haltReason === 'horizon') html += '<div class="tl-horizon">&#8250; the enemy chooses here</div>';
  el.innerHTML = html;
  const cells = /** @type {HTMLElement[]} */ ([...el.querySelectorAll('.tl-cell')]);
  let dragging = false;
  const pick = (/** @type {Event} */ e) => {
    const t = /** @type {HTMLElement} */ (e.target);
    if (t && t.dataset && t.dataset.i !== undefined) onScrub(Number(t.dataset.i));
  };
  el.addEventListener('mousedown', (e) => { dragging = true; pick(e); });
  el.addEventListener('mouseover', (e) => { if (dragging) pick(e); });
  el.addEventListener('mouseup', () => { dragging = false; });
  el.addEventListener('mouseleave', () => { dragging = false; });
  return {
    el,
    /** @param {number} i */
    mark(i) { for (const c of cells) c.classList.toggle('sel', Number(c.dataset.i) === i); },
  };
}
