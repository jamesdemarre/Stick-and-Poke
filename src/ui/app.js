// @ts-check
// The one place screens read and write the save. Persisting goes through platform/storage.js.
import { createStorage } from '../platform/storage.js';
import { newSave } from '../core/save.js';
import { configureAudio } from '../platform/audio.js';

const storage = createStorage();
const loaded = storage.load();

configureAudio(() => ({ volume: app.save.settings.volume, sound: app.save.settings.sound }));

export const app = {
  save: loaded.save,
  /** A message to show once (for example "your save could not be read"). @type {string|null} */
  notice: loaded.notice,
  persist() { storage.write(app.save); },
  /** The battle replay being played or last played (for Copy debug replay). @type {any} */
  lastReplay: null,
  /** Delete everything and start fresh. */
  wipe() { storage.clear(); app.save = newSave(); app.persist(); },
  /** @param {ReturnType<typeof newSave>} save */
  replace(save) { app.save = save; app.persist(); },
};

/** Apply the settings that change the whole page (the readable-text font). */
export function applySettings() {
  document.body.classList.toggle('readable', !!app.save.settings.readableText);
}

/** Whether motion effects are off, from the setting or the system. */
export function reduceMotion() {
  const s = app.save.settings.reduceMotion;
  if (s === 'on') return true;
  if (s === 'off') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
