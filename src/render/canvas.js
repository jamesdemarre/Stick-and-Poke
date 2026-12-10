// @ts-check
// Canvas sizing constants and the palette mirror (spec 10.2, 10.3). Pure: no DOM access at import time.

/** Logical arena size. All overlay coordinates use this space. */
export const LOGICAL_W = 960;
export const LOGICAL_H = 540;

/** Low-res world buffer; scaled x2 to the logical size with smoothing off. */
export const LOW_RES = Object.freeze({ w: 480, h: 270 });

/** Palette (spec 10.2). Keep in sync with the CSS variables in style.css. */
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
