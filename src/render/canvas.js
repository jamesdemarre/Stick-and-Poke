// @ts-check
/**
 * Canvas sizing, DPR and the logical 960×540 coordinate space.
 * The palette (Section 10.2) mirrors the CSS variables in style.css and is used from M0.
 * Sizing and DPR handling are planned for milestone M2. See docs/GAME_SPEC.md, Section 5.4, 10.2.
 */

/** Logical drawing size. */
export const LOGICAL_WIDTH = 960;
export const LOGICAL_HEIGHT = 540;

/** Palette, mirrored from the CSS variables in style.css. */
export const PALETTE = Object.freeze({
  nightViolet: '#1b0f2e',
  duskPurple: '#3d1f5c',
  wizardTeal: '#1f6f78',
  sunsetMagenta: '#c2306e',
  emberOrange: '#f0803c',
  moltenGold: '#f5c542',
  bone: '#efe3c8',
  bloodRed: '#b3202a',
  moss: '#5f8a3a',
});
