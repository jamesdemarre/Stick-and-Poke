// @ts-check
// localStorage wrapper: the only file that touches it (spec 12). Takes a backend so tests can pass a fake.
import { newSave, serialize, deserialize } from '../core/save.js';

export const SAVE_KEY = 'stick-and-poke/save';

/** @param {Pick<Storage, 'getItem'|'setItem'|'removeItem'>|null} [backend] */
export function createStorage(backend = typeof localStorage !== 'undefined' ? localStorage : null) {
  let corruptCount = 0;
  return {
    /** Load the save, or a fresh one. A corrupt save is kept under `save-corrupt-<n>` and reported in `notice`. */
    load() {
      let text = null;
      try { text = backend ? backend.getItem(SAVE_KEY) : null; } catch { text = null; }
      if (text === null) return { save: newSave(), notice: null };
      const r = deserialize(text);
      if (r.ok) return { save: r.save, notice: null };
      try {
        while (backend && backend.getItem(`${SAVE_KEY}-corrupt-${corruptCount}`) !== null) corruptCount += 1;
        if (backend) backend.setItem(`${SAVE_KEY}-corrupt-${corruptCount}`, text);
      } catch { /* ignore */ }
      return { save: newSave(), notice: `Your save could not be read (${r.error}). A copy was kept and a new game started.` };
    },
    /** @param {ReturnType<typeof newSave>} save */
    write(save) { try { if (backend) backend.setItem(SAVE_KEY, serialize(save)); return true; } catch { return false; } },
    clear() { try { if (backend) backend.removeItem(SAVE_KEY); } catch { /* ignore */ } },
  };
}
