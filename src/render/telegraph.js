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
