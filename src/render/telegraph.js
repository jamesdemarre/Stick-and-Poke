// @ts-check
// Crisp overlay drawn on the arena canvas: danger cells with tick numbers and height icons (spec 5.2). Never dithered
// or warped. Patterns as well as colors, so color-blind players can read them: stripes = low, dots = overhead,
// solid = mid, crosshatch = grab.

/** @param {CanvasRenderingContext2D} ctx @param {number} x @param {number} y @param {string} height @param {string} color */
export function drawHeightIcon(ctx, x, y, height, color = '#efe3c8') {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (height === 'low') { ctx.moveTo(x - 7, y - 5); ctx.lineTo(x + 7, y - 5); ctx.lineTo(x, y + 7); }
  else if (height === 'overhead') { ctx.moveTo(x - 7, y + 5); ctx.lineTo(x + 7, y + 5); ctx.lineTo(x, y - 7); }
  else if (height === 'grab') { ctx.rect(x - 6, y - 6, 12, 12); }
  else { ctx.moveTo(x, y - 7); ctx.lineTo(x + 7, y); ctx.lineTo(x, y + 7); ctx.lineTo(x - 7, y); }
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
  if (height === 'grab') { ctx.fillStyle = '#000'; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center'; ctx.fillText('G', x, y + 4); }
  ctx.restore();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {(cell: number) => {quad: {x:number,y:number}[], center: {x:number,y:number}}} cellQuad logical-space quad of a cell
 * @param {{cell:number, ticks:number[], height:string}[]} cells
 * @param {string} [color]
 */
export function drawDangerCells(ctx, cellQuad, cells, color = '179,32,42') {
  for (const c of cells) {
    const { quad, center } = cellQuad(c.cell);
    ctx.save();
    ctx.beginPath();
    quad.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.fillStyle = `rgba(${color},0.42)`;
    ctx.fill();
    ctx.clip();
    const xs = quad.map((p) => p.x), ys = quad.map((p) => p.y);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    ctx.strokeStyle = `rgba(${color},0.95)`;
    ctx.fillStyle = `rgba(${color},0.95)`;
    ctx.lineWidth = 2;
    if (c.height === 'low' || c.height === 'grab') {
      for (let x = x0 - (y1 - y0); x < x1; x += 9) { ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x + (y1 - y0), y0); ctx.stroke(); }
    }
    if (c.height === 'grab') {
      for (let x = x0; x < x1 + (y1 - y0); x += 9) { ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x - (y1 - y0), y0); ctx.stroke(); }
    }
    if (c.height === 'overhead') {
      for (let y = y0 + 3; y < y1; y += 7) for (let x = x0 + ((y / 7) % 2 ? 3 : 0); x < x1; x += 7) ctx.fillRect(x, y, 2, 2);
    }
    ctx.restore();
    ctx.beginPath();
    quad.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.strokeStyle = '#b3202a';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawHeightIcon(ctx, quad[3].x + 14, quad[3].y - 14, c.height);
    ctx.font = 'bold 18px "Pixelify Sans", monospace';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#000';
    const label = c.ticks.length > 3 ? `${c.ticks[0]}-${c.ticks[c.ticks.length - 1]}` : c.ticks.join(',');
    ctx.strokeText(label, center.x, center.y + 6);
    ctx.fillStyle = '#f5c542';
    ctx.fillText(label, center.x, center.y + 6);
  }
}

/** Cell numbers along the ground. @param {CanvasRenderingContext2D} ctx @param {(cell:number)=>{quad:{x:number,y:number}[],center:{x:number,y:number}}} cellQuad @param {number} width */
export function drawCellNumbers(ctx, cellQuad, width) {
  ctx.font = '13px "Pixelify Sans", monospace';
  ctx.textAlign = 'center';
  for (let c = 0; c < width; c++) {
    const { quad } = cellQuad(c);
    const y = Math.max(quad[2].y, quad[3].y) + 14;
    const x = (quad[2].x + quad[3].x) / 2;
    ctx.fillStyle = '#000'; ctx.fillText(String(c), x + 1, y + 1);
    ctx.fillStyle = 'rgba(239,227,200,0.85)'; ctx.fillText(String(c), x, y);
  }
}

const HAZARD = { poison: { rgb: '90,200,70', name: 'POISON', letter: 'P' }, fire: { rgb: '255,130,40', name: 'FIRE', letter: 'F' }, rock: { rgb: '170,170,180', name: 'ROCK', letter: 'R' } };

/**
 * Every telegraph says what it is with a pattern AND a mark, never by color alone (color-blind safe, spec M9).
 * A test checks that all patterns are different and every kind has a mark.
 */
export const TELEGRAPH_KINDS = {
  mid: { pattern: 'solid', mark: 'diamond' },
  low: { pattern: 'diagonal-stripes', mark: 'triangle-down' },
  overhead: { pattern: 'dots', mark: 'triangle-up' },
  grab: { pattern: 'crosshatch', mark: 'G' },
  poison: { pattern: 'rings', mark: 'P' },
  fire: { pattern: 'vertical-lines', mark: 'F' },
  rock: { pattern: 'grid', mark: 'R' },
};

/**
 * Hazard cells (spec 7.4): pulsing patterned cells with a tick countdown. Poison = dots, fire = stripes, rock = crosshatch.
 * `in` is ticks until it hurts (0 or less = hurting now).
 * @param {CanvasRenderingContext2D} ctx @param {(cell:number)=>{quad:{x:number,y:number}[],center:{x:number,y:number}}} cellQuad
 * @param {{cell:number, kind:string, in:number, planned?: boolean}[]} list @param {number} t seconds
 */
export function drawHazards(ctx, cellQuad, list, t) {
  for (const h of list) {
    const st = /** @type {any} */ (HAZARD)[h.kind] || HAZARD.fire;
    const { quad, center } = cellQuad(h.cell);
    const live = h.in <= 0;
    const pulse = 0.5 + 0.5 * Math.sin(t * (live ? 14 : 6));
    ctx.save();
    ctx.beginPath();
    quad.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.fillStyle = `rgba(${st.rgb},${(live ? 0.5 : 0.25) + pulse * 0.2})`;
    ctx.fill();
    ctx.clip();
    const xs = quad.map((p) => p.x), ys = quad.map((p) => p.y);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    ctx.strokeStyle = `rgba(${st.rgb},0.95)`;
    ctx.fillStyle = `rgba(${st.rgb},0.95)`;
    ctx.lineWidth = 2;
    if (h.kind === 'poison') { for (let y = y0 + 5; y < y1; y += 11) for (let x = x0 + ((y / 11) % 2 ? 5 : 0); x < x1; x += 11) { ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 7); ctx.stroke(); } }
    else if (h.kind === 'fire') { for (let x = x0; x < x1; x += 7) { ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x, y0); ctx.stroke(); } }
    else { for (let x = x0; x < x1; x += 9) { ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke(); } for (let y = y0; y < y1; y += 9) { ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); } }
    ctx.restore();
    ctx.beginPath();
    quad.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.setLineDash(h.planned ? [6, 5] : []);
    ctx.strokeStyle = `rgba(${st.rgb},1)`;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = 'bold 17px "Pixelify Sans", monospace';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#000';
    const label = `${st.letter}${live ? '!' : h.in}`;
    ctx.strokeText(label, center.x, center.y + 6);
    ctx.fillStyle = '#fff';
    ctx.fillText(label, center.x, center.y + 6);
  }
}

/**
 * Board entities (spec 9.8): crates with their countdown and contents, bombs with a fuse number and their blast cells,
 * tripwires as a thin line. Shape and letter, never color alone. @param {CanvasRenderingContext2D} ctx @param {(c:number)=>any} cellQuad
 * @param {{kind:string, pos:number, in:number, landed?: boolean, contents?: string|null, label?: string}[]} list @param {number} t
 */
export function drawEntities(ctx, cellQuad, list, t) {
  for (const e of list) {
    const { quad, center } = cellQuad(e.pos);
    ctx.save();
    if (e.kind === 'bomb') {
      // blast zone: this cell and both neighbors, outlined
      for (const d of [-1, 0, 1]) {
        const q = cellQuad(e.pos + d);
        if (!q) continue;
        ctx.beginPath(); q.quad.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath();
        ctx.fillStyle = `rgba(255,90,40,${0.12 + 0.1 * Math.sin(t * 8)})`; ctx.fill();
        ctx.setLineDash([5, 4]); ctx.strokeStyle = '#ff7a3a'; ctx.lineWidth = 2; ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(center.x, center.y - 10, 11, 0, 7); ctx.fill();
      ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(center.x + 5, center.y - 20); ctx.lineTo(center.x + 11, center.y - 28); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 13px "Pixelify Sans", monospace'; ctx.textAlign = 'center';
      ctx.fillText(`B${e.in}`, center.x, center.y - 6);
    } else if (e.kind === 'crate') {
      const y = e.landed ? center.y - 10 : center.y - 10 - e.in * 14;
      ctx.globalAlpha = e.landed ? 1 : 0.55;
      ctx.fillStyle = '#b8863a'; ctx.fillRect(center.x - 13, y - 13, 26, 26);
      ctx.strokeStyle = '#5a3a12'; ctx.lineWidth = 3; ctx.strokeRect(center.x - 13, y - 13, 26, 26);
      ctx.beginPath(); ctx.moveTo(center.x - 13, y - 13); ctx.lineTo(center.x + 13, y + 13); ctx.moveTo(center.x + 13, y - 13); ctx.lineTo(center.x - 13, y + 13); ctx.stroke();
      ctx.globalAlpha = 1;
      if (!e.landed) {
        ctx.beginPath(); quad.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath();
        ctx.setLineDash([4, 4]); ctx.strokeStyle = '#f5c542'; ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 13px "Pixelify Sans", monospace'; ctx.textAlign = 'center'; ctx.fillText(`C${e.in}`, center.x, center.y + 6);
      }
      if (e.label) { ctx.fillStyle = '#f5c542'; ctx.font = '12px "Pixelify Sans", monospace'; ctx.textAlign = 'center'; ctx.fillText(e.label, center.x, y - 20); }
    } else if (e.kind === 'guardian') {
      const ph = { striker: 'S', bulwark: 'B', totem: 'T' }[/** @type {'striker'} */ (e.role)] || 'G';
      ctx.fillStyle = '#c9a23a'; ctx.strokeStyle = '#3a2a08'; ctx.lineWidth = 3;
      ctx.beginPath();
      if (e.role === 'striker') { ctx.moveTo(center.x, center.y - 52); ctx.lineTo(center.x + 18, center.y - 12); ctx.lineTo(center.x - 18, center.y - 12); ctx.closePath(); }
      else if (e.role === 'totem') { ctx.moveTo(center.x, center.y - 54); ctx.lineTo(center.x + 14, center.y - 32); ctx.lineTo(center.x, center.y - 10); ctx.lineTo(center.x - 14, center.y - 32); ctx.closePath(); }
      else ctx.rect(center.x - 16, center.y - 48, 32, 36);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1b0f2e'; ctx.font = 'bold 15px "Pixelify Sans", monospace'; ctx.textAlign = 'center'; ctx.fillText(ph, center.x, center.y - 24);
      ctx.fillStyle = '#fff'; ctx.font = '12px "Pixelify Sans", monospace';
      ctx.fillText(`${e.hp}hp${e.role !== 'bulwark' ? ` T${e.in}` : ''}`, center.x, center.y - 58);
    } else if (e.kind === 'snare') {
      ctx.fillStyle = '#3a2a5a'; ctx.strokeStyle = '#f5c542'; ctx.lineWidth = 2;
      ctx.fillRect(center.x - 10, center.y - 24, 20, 28); ctx.strokeRect(center.x - 10, center.y - 24, 20, 28);
      ctx.fillStyle = '#f5c542'; ctx.font = 'bold 13px "Pixelify Sans", monospace'; ctx.textAlign = 'center'; ctx.fillText('?', center.x, center.y - 5);
    } else if (e.kind === 'facedown') {
      ctx.fillStyle = '#3a2a5a'; ctx.fillRect(center.x - 14, center.y - 26, 28, 24);
      ctx.strokeStyle = '#c0a0ff'; ctx.lineWidth = 2; ctx.strokeRect(center.x - 14, center.y - 26, 28, 24);
      ctx.fillStyle = '#c0a0ff'; ctx.font = 'bold 16px "Pixelify Sans", monospace'; ctx.textAlign = 'center'; ctx.fillText('?', center.x, center.y - 8);
    } else if (e.kind === 'tripwire') {
      ctx.strokeStyle = '#d8d8d8'; ctx.lineWidth = 2; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(center.x - 30, center.y - 4); ctx.lineTo(center.x + 30, center.y - 4); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#d8d8d8'; ctx.font = '11px "Pixelify Sans", monospace'; ctx.textAlign = 'center'; ctx.fillText('WIRE', center.x, center.y - 10);
    }
    ctx.restore();
  }
}

/**
 * Stage edges and pits (spec 18.6), in the crisp overlay: cliffs are dark voids with a red rim, pits are dark holes,
 * breakable walls show a crack meter, and a fighter on the last cell before a cliff gets a pulsing red warning glow.
 * @param {CanvasRenderingContext2D} ctx @param {(c:number)=>any} cellQuad
 * @param {{width:number, edges:{left:string,right:string}, wallHp?:{left:number,right:number}, features?:any[]}} stage @param {number[]} fighterCells @param {number} t
 */
export function drawStageOverlay(ctx, cellQuad, stage, fighterCells, t) {
  const poly = (/** @type {any} */ q, /** @type {string} */ fill, /** @type {string|null} */ stroke) => {
    ctx.beginPath(); q.quad.forEach((/** @type {any} */ p, /** @type {number} */ i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
  };
  const label = (/** @type {any} */ q, /** @type {string} */ text, /** @type {string} */ color) => {
    ctx.fillStyle = color; ctx.font = 'bold 12px "Pixelify Sans", monospace'; ctx.textAlign = 'center';
    ctx.fillText(text, q.center.x, q.center.y - 4);
  };
  ctx.save();
  for (const side of /** @type {const} */ (['left', 'right'])) {
    const kind = stage.edges[side];
    const out = side === 'left' ? -1 : stage.width;
    const edgeCell = side === 'left' ? 0 : stage.width - 1;
    if (kind === 'cliff') {
      for (const k of [0, 1]) { const q = cellQuad(side === 'left' ? out - k : out + k); if (q) poly(q, 'rgba(4,2,10,0.92)', k === 0 ? '#ff4a3a' : null); }
      const q = cellQuad(out); if (q) label(q, 'CLIFF', '#ff8a7a');
      const eq = cellQuad(edgeCell);
      if (eq) { poly(eq, 'rgba(255,60,40,0.14)', '#ff4a3a'); ctx.fillStyle = '#ff8a7a'; ctx.font = 'bold 12px "Pixelify Sans", monospace'; ctx.textAlign = 'center'; ctx.fillText('EDGE: KO', eq.center.x, eq.center.y - 40); }
    } else if (kind === 'breakable') {
      const q = cellQuad(edgeCell);
      const hp = (stage.wallHp && stage.wallHp[side]) ?? 3;
      if (q) {
        for (let i = 0; i < 3; i++) { ctx.fillStyle = i < hp ? '#e0b080' : '#4a3a2a'; ctx.fillRect(q.center.x - 22 + i * 16, q.center.y - 70, 12, 6); }
        label({ center: { x: q.center.x, y: q.center.y - 60 } }, 'WALL', '#e0b080');
      }
    }
  }
  for (const f of stage.features || []) {
    if (f.kind !== 'pit') continue;
    const q = cellQuad(f.cell);
    if (q) { poly(q, 'rgba(10,4,2,0.88)', '#c0603a'); label(q, 'PIT', '#e0a070'); }
  }
  for (const c of fighterCells) {
    const edge = (stage.edges.left === 'cliff' && c === 0) || (stage.edges.right === 'cliff' && c === stage.width - 1);
    if (!edge) continue;
    const q = cellQuad(c);
    if (q) poly(q, `rgba(255,40,30,${0.18 + 0.14 * Math.sin(t * 7)})`, '#ff3a2a');
  }
  ctx.restore();
}
