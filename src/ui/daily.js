// @ts-check
// The Daily Challenge screen (spec 18.1): today's character and modifier, a countdown, your streak and result.
import { app } from './app.js';
import { startDaily } from './run.js';
import { dailyConfig, hasScored, streakOf, shareText, DAILY_EMBERS } from '../core/daily.js';
import { HEAT_LEVELS } from '../data/heat.js';
import { CHARACTERS } from '../data/hearth.js';
import { utcDate, msToNextDaily, countdownText } from '../platform/clock.js';

const esc = (/** @type {string} */ s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] || c));

/** @type {import('./router.js').ScreenFactory} */
export function createDaily(router) {
  const el = document.createElement('div');
  el.className = 'run-screen node-screen';
  const date = utcDate();
  const cfg = dailyConfig(date);
  const meta = app.save.meta;
  const char = CHARACTERS.find((c) => c.id === cfg.character);
  const mod = HEAT_LEVELS[cfg.modifier - 1];
  const done = hasScored(meta, date);
  const result = done ? /** @type {any} */ (meta.daily).results[date] : null;
  el.innerHTML = `<div class="panel-box window"><h2>Daily Challenge ${date}</h2>
    <p>Everyone plays the same run today. Base stats only; Hearth upgrades are ignored.</p>
    <p><b>Today you are ${esc(char ? char.name : cfg.character)}</b> (on trial, even if you have not unlocked them).</p>
    <p><b>Modifier: ${esc(mod.name)}</b>: ${esc(mod.text)}</p>
    <p class="c-text">Next daily in ${countdownText(msToNextDaily())}. Streak: ${streakOf(meta, date)} day(s). Finishing today's scored run pays ${DAILY_EMBERS} Embers, once.</p>
    ${result ? `<pre class="share">${esc(shareText(result))}</pre><button class="btn" data-act="share" type="button">Copy result</button>` : ''}
    <button class="btn big" data-act="${done ? 'practice' : 'play'}" type="button">${done ? 'Play again (practice)' : 'Play today\u2019s run'}</button>
    <button class="btn" data-act="back" type="button">Back</button></div>`;
  el.addEventListener('click', (e) => {
    const t = /** @type {HTMLElement} */ (e.target).closest('button');
    if (!t) return;
    const a = t.dataset.act;
    if (a === 'play') startDaily(router, date, false);
    else if (a === 'practice') startDaily(router, date, true);
    else if (a === 'share') { try { navigator.clipboard.writeText(shareText(result)); t.textContent = 'Copied'; } catch { /* no clipboard */ } }
    else if (a === 'back') router.show('hearth');
  });
  return { el };
}
