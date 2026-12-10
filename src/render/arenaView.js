// @ts-check
// Composes one arena frame (spec 5.3, 5.4): the cached low-res world, danger cells, the clean character layer (fighters
// and ghosts), then crisp overlays. Browser only. It reads state, never mutates it.
import { LowResScreen } from './screen.js';
import { LOW_RES, LOGICAL_W, LOGICAL_H } from './canvas.js';
import { battleCamera, projectCell, projectTriangles, sortBackToFront, project, CLEAN_LIGHT } from './gfx3d.js';
import { buildBattleStage, renderBattleWorld } from './background.js';
import { fighterTriangles, FIGHTER_LOOK, DUMMY_LOOK, ASCENDANT_LOOK, FORM_LOOK, CONTESTANT_LOOK, DUELIST_LOOK, ROGUE_LOOK } from './fighterDraw.js';
import { drawDangerCells, drawCellNumbers, drawHazards, drawEntities, drawStageOverlay } from './telegraph.js';
import { drawFloaters, shakeOffset, drawBursts } from './fx.js';
import { ENEMIES } from '../data/enemies.act1.js';
import { hex } from './gfx3d.js';

/** @typedef {import('./skeleton.js').Pose} Pose */
/** @typedef {{ defId: string, pos: number, facing: 1|-1, pose: Pose, ki?: number|null, form?: string|null, hype?: number|null }} FigureView */

/** @type {Record<string, any>} */ const looks = {};
const lookFor = (/** @type {string} */ defId) => {
  if (defId === 'fighter') return FIGHTER_LOOK;
  if (defId === 'ascendant') return ASCENDANT_LOOK;
  if (defId === 'contestant') return CONTESTANT_LOOK;
  if (defId === 'duelist') return DUELIST_LOOK;
  if (defId === 'rogue') return ROGUE_LOOK;
  if (defId === 'dummy' || !ENEMIES[defId]) return DUMMY_LOOK;
  const l = ENEMIES[defId].look;
  return (looks[defId] ||= { ...DUMMY_LOOK, skin: hex(l.skin), cloth: hex(l.cloth), trim: hex(l.cloth), hair: hex(l.cloth), scale: l.scale, faceId: defId });
};
const TINT = { player: [60, 190, 205], enemy: [230, 70, 70] };

export class ArenaView {
  /** @param {HTMLCanvasElement} canvas @param {number} [width] */
  constructor(canvas, width = 12, stageId = 'act1') {
    this.ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
    this.width = width;
    this.world = new LowResScreen(LOW_RES.w, LOW_RES.h);
    this.hero = new LowResScreen(LOGICAL_W, LOGICAL_H, { clean: true });
    this.camHi = battleCamera(LOGICAL_W, LOGICAL_H);
    renderBattleWorld(this.world, buildBattleStage(width, stageId), stageId);
    /** @param {number} c */
    this.cellQuad = (c) => projectCell(this.camHi, c, 0.62, LOGICAL_W);
  }

  /** Triangles of one figure, in world space. @param {FigureView} f @param {number} t */
  figure(f, t) {
    return fighterTriangles(lookFor(f.defId), f.pose, { x: f.pos + 0.5, facing: f.facing, t, ki: f.ki, form: f.form, hype: f.hype });
  }

  /**
   * @param {{
   *   figures: FigureView[],
   *   ghosts?: {figure: FigureView, who: 'player'|'enemy'}[],
   *   dangerCells?: {cell:number, ticks:number[], height:string}[],
   *   hazards?: {cell:number, kind:string, in:number, planned?: boolean}[],
   *   entities?: {kind:string, pos:number, in:number, hp?: number, role?: string, landed?: boolean, contents?: string|null, label?: string}[],
   *   floaters?: import('./fx.js').Floater[],
   *   shake?: {power: number, age: number, life: number},
   *   projectiles?: {pos: number, dir: number}[],
   *   bursts?: import('./fx.js').Burst[],
   *   zoom?: {k: number, x: number, y: number},
   *   time?: number,
   * }} v
   */
  draw(v) {
    const ctx = this.ctx;
    const t = v.time || 0;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (v.zoom) { ctx.translate(v.zoom.x, v.zoom.y); ctx.scale(v.zoom.k, v.zoom.k); ctx.translate(-v.zoom.x, -v.zoom.y); }
    if (v.shake) { const o = shakeOffset(v.shake.power, v.shake.age, v.shake.life); ctx.translate(o.x, o.y); }
    this.world.present(ctx, LOGICAL_W, LOGICAL_H);
    if (v.stage) drawStageOverlay(ctx, this.cellQuad, v.stage, (v.figures || []).map((/** @type {any} */ f) => Math.round(f.pos)), t);
    if (v.dangerCells && v.dangerCells.length) drawDangerCells(ctx, this.cellQuad, v.dangerCells);
    if (v.hazards && v.hazards.length) drawHazards(ctx, this.cellQuad, v.hazards, t);
    if (v.entities && v.entities.length) drawEntities(ctx, this.cellQuad, v.entities, t);
    drawCellNumbers(ctx, this.cellQuad, this.width);

    const hero = this.hero;
    hero.clear();
    for (const f of v.figures) {
      const p = project(this.camHi, [f.pos + 0.5, 0, 0]);
      if (p) hero.shadow(p.x, p.y, 44, 44 * 0.28);
      // The Ascendant's aura: a see-through glow behind the body that grows with Ki and takes its form's color.
      if (p && f.defId === 'ascendant' && f.ki !== undefined && f.ki !== null && (f.ki >= 3 || (f.form && f.form !== 'base'))) {
        const col = /** @type {any} */ (FORM_LOOK)[f.form || 'base'].aura || [255, 235, 160];
        const k = Math.min(10, f.ki) / 10, ctx = hero.ctx;
        ctx.save();
        for (let i = 0; i < 3; i++) {
          ctx.globalAlpha = 0.14 + (f.form && f.form !== 'base' ? 0.06 : 0);
          ctx.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y - 70, 34 + k * 26 + i * 9 + Math.sin(t * 5 + i) * 2, 82 + k * 30 + i * 10, 0, 0, 7);
          ctx.fill();
        }
        ctx.restore();
      }
    }
    const tris = v.figures.flatMap((f) => this.figure(f, t));
    hero.draw(sortBackToFront(projectTriangles(this.camHi, tris, { light: CLEAN_LIGHT, snap: false })));
    for (const g of v.ghosts || []) {
      const tint = TINT[g.who];
      const proj = projectTriangles(this.camHi, this.figure(g.figure, t), { light: CLEAN_LIGHT, snap: false }).map((s) => {
        const base = s.tex ? [200, 180, 160] : s.rgb;
        return { ...s, tex: undefined, rgb: /** @type {[number,number,number]} */ ([base[0] * 0.35 + tint[0] * 0.65, base[1] * 0.35 + tint[1] * 0.65, base[2] * 0.35 + tint[2] * 0.65]) };
      });
      hero.ctx.globalAlpha = 0.55;
      hero.draw(sortBackToFront(proj));
      hero.ctx.globalAlpha = 1;
    }
    ctx.drawImage(hero.canvas, 0, 0);
    for (const p of v.projectiles || []) {
      const q = project(this.camHi, [p.pos + 0.5, 0.95, 0]);
      if (!q) continue;
      const pulse = 1 + Math.sin(t * 14) * 0.15;
      ctx.save(); ctx.translate(q.x, q.y);
      ctx.fillStyle = 'rgba(190,120,255,0.35)'; ctx.beginPath(); ctx.arc(0, 0, 26 * pulse, 0, 7); ctx.fill();
      ctx.fillStyle = '#d9a8ff'; ctx.strokeStyle = '#3a1a5a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 14 * pulse, 0, 7); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    if (v.bursts) drawBursts(ctx, v.bursts);
    if (v.floaters) drawFloaters(ctx, v.floaters);
    ctx.restore();
  }

  /** Logical-space position above a fighter's head (for floating text). @param {number} cell */
  headPoint(cell) {
    const p = project(this.camHi, [cell + 0.5, 1.9, 0]);
    return p ? { x: p.x, y: p.y } : { x: 0, y: 0 };
  }
}
