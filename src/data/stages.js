// @ts-check
// Battle stages (spec 18.6). `theme` picks the look (act1 to act3); `edges` are 'wall', 'cliff' (ring-out) or 'breakable'
// (a wall with 3 HP that becomes a cliff); `pits` are cells that drop a fighter for 3 damage. Pure data.

/** @typedef {{id: string, name: string, act: number, theme: string, width: number, edges: {left: string, right: string}, pits: number[], glyph: string, boss?: boolean}} StageDef */

/** @type {Record<string, StageDef>} */
export const STAGES = {
  forestClearing: { id: 'forestClearing', name: 'Forest Clearing', act: 1, theme: 'act1', width: 12, edges: { left: 'wall', right: 'wall' }, pits: [], glyph: '▮' },
  ravineLedge: { id: 'ravineLedge', name: 'Ravine Ledge', act: 1, theme: 'act1', width: 12, edges: { left: 'wall', right: 'cliff' }, pits: [], glyph: '⚠' },
  oldMill: { id: 'oldMill', name: 'Old Mill', act: 1, theme: 'act1', width: 12, edges: { left: 'breakable', right: 'wall' }, pits: [], glyph: '✖' },
  rottenBridge: { id: 'rottenBridge', name: 'Rotten Bridge', act: 2, theme: 'act2', width: 8, edges: { left: 'cliff', right: 'cliff' }, pits: [], glyph: '═' },
  sunkenGraveyard: { id: 'sunkenGraveyard', name: 'Sunken Graveyard', act: 2, theme: 'act2', width: 12, edges: { left: 'wall', right: 'wall' }, pits: [4, 7], glyph: '○' },
  volcanoRim: { id: 'volcanoRim', name: 'Volcano Rim', act: 3, theme: 'act3', width: 12, edges: { left: 'wall', right: 'cliff' }, pits: [5], glyph: '⚠' },
  castleGate: { id: 'castleGate', name: 'Castle Gate', act: 3, theme: 'act3', width: 12, edges: { left: 'breakable', right: 'breakable' }, pits: [], glyph: '✖' },
  // bosses get their own stage (walls and no pits, so a boss fight is about the boss)
  wardenHall: { id: 'wardenHall', name: "The Warden's Hall", act: 1, theme: 'act1', width: 12, edges: { left: 'wall', right: 'wall' }, pits: [], glyph: '♛', boss: true },
  fenThrone: { id: 'fenThrone', name: 'The Fen Throne', act: 2, theme: 'act2', width: 12, edges: { left: 'wall', right: 'wall' }, pits: [], glyph: '♛', boss: true },
  wyrmPeak: { id: 'wyrmPeak', name: "The Wyrm's Peak", act: 3, theme: 'act3', width: 12, edges: { left: 'wall', right: 'wall' }, pits: [], glyph: '♛', boss: true },
};

/** The normal stages of an act, in order. @param {number} act */
export const stagesOfAct = (act) => Object.values(STAGES).filter((s) => s.act === act && !s.boss).map((s) => s.id);
/** The boss stage of an act. @param {number} act */
export const bossStageOfAct = (act) => /** @type {StageDef} */ (Object.values(STAGES).find((s) => s.act === act && s.boss)).id;

export const WALL_HP = 3;
export const PIT_DAMAGE = 3;
export const HEAVY_RINGOUT_PCT = 25;
