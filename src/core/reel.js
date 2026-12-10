// @ts-check
// The Fight Reel (spec 19): every exchange of a fight, back to back, from the frames of each runUntilHalt call.

/** @param {{frames: any[]}[]} runs the results of each run of the fight, in order @returns {any[]} */
export function buildReel(runs) {
  return runs.flatMap((r) => r.frames);
}

/** Index of the frame holding the KO blow, or -1. @param {any[]} reel */
export function finishIndex(reel) {
  for (let i = reel.length - 1; i >= 0; i--) if (reel[i].events.some((/** @type {any} */ e) => e.type === 'ko')) return i;
  return -1;
}
