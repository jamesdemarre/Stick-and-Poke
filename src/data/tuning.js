// @ts-check
// Global numbers (spec 3.3). All starting points; balance lives here.

export const TUNING = Object.freeze({
  momentumMax: 2,
  player: { maxHp: 30, maxStamina: 5, startStamina: 3, maxGuard: 6, loadoutSlots: 8 },
  staminaRegenEvery: 3,
  guardRegenEvery: 4,
  guardBreakStun: 5,
  parriedStun: 4,
  knockdownTicks: 4,
  wallSplatHitstun: 2,
  wallBounceHitstun: 3,
  wallSplatDamage: 1,
  comboStepPct: 15,
  comboMinPct: 40,
  comboHitstunEvery: 3,
  comboEndTicks: 4,
  antiAirBonus: 2,
  tickCap: 40,
  playerStart: 3,
  enemyStart: 8,
  defaultStage: { id: 'default', width: 12, edges: { left: 'wall', right: 'wall' }, features: [] },
});
