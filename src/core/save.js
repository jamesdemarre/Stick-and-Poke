// @ts-check
// Serialize, validate and migrate the save (spec 12). The save is plain JSON:
// {version, meta, run: Run|null, settings}. A run in progress carries its battle in `run.battle`.
import { createMeta } from './meta.js';

export const SAVE_VERSION = 1;

/** @typedef {{animSpeed: number, reduceMotion: 'system'|'on'|'off', volume: number, sound: boolean, screenShake: boolean, hitStop: boolean, readableText: boolean}} Settings */

/** @returns {Settings} */
export const defaultSettings = () => ({ animSpeed: 1, reduceMotion: 'system', volume: 0.5, sound: true, screenShake: true, hitStop: true, readableText: false });

/** @returns {{version: number, meta: import('./meta.js').Meta, run: any, settings: Settings, replays?: {replay: any, kept: boolean, label: string}[]}} */
export function newSave() {
  return { version: SAVE_VERSION, meta: createMeta(), run: null, settings: defaultSettings(), replays: [] };
}

/** @param {ReturnType<typeof newSave>} save */
export const serialize = (save) => JSON.stringify(save);

/**
 * Upgrade an older save, one version at a time. Version 0 was a flat `{embers, unlocks, settings}` object.
 * @param {any} data @returns {any}
 */
export function migrate(data) {
  let d = data;
  let v = Number.isInteger(d && d.version) ? d.version : 0;
  if (v < 1) {
    const meta = createMeta();
    meta.embers = Number(d.embers) || 0;
    meta.unlockedMoves = [...new Set([...meta.unlockedMoves, ...(Array.isArray(d.unlocks) ? d.unlocks : [])])];
    d = { version: 1, meta, run: null, settings: { ...defaultSettings(), ...(d.settings || {}) } };
    v = 1;
  }
  // (future versions: if (v < 2) { ... v = 2; })
  return d;
}

/** Check the shape of a (migrated) save. @param {any} d */
export function isValid(d) {
  return !!d && typeof d === 'object' && d.version === SAVE_VERSION
    && !!d.meta && typeof d.meta.embers === 'number' && d.meta.embers >= 0 && !!d.meta.upgrades && Array.isArray(d.meta.unlockedMoves)
    && !!d.meta.stats && Array.isArray(d.meta.history) && !!d.meta.bestiary
    && !!d.settings && typeof d.settings.animSpeed === 'number'
    && (d.run === null || (typeof d.run === 'object' && typeof d.run.hp === 'number' && Array.isArray(d.run.loadout)));
}

/**
 * Parse, migrate and validate saved text. Corrupt input returns ok: false (the caller backs it up and starts fresh).
 * @param {string} text @returns {{ok: true, save: ReturnType<typeof newSave>} | {ok: false, error: string}}
 */
export function deserialize(text) {
  let data;
  try { data = JSON.parse(text); } catch { return { ok: false, error: 'not valid JSON' }; }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { ok: false, error: 'not a save' };
  if (Number.isInteger(data.version) && data.version > SAVE_VERSION) return { ok: false, error: 'saved by a newer version' };
  let migrated;
  try { migrated = migrate(data); } catch { return { ok: false, error: 'could not migrate' }; }
  // fill settings fields added later
  if (migrated && !Array.isArray(migrated.replays)) migrated.replays = [];
  if (migrated && migrated.settings) migrated.settings = { ...defaultSettings(), ...migrated.settings };
  return isValid(migrated) ? { ok: true, save: migrated } : { ok: false, error: 'invalid shape' };
}
