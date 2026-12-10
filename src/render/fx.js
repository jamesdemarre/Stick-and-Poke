// @ts-check
// Hit sparks, screen shake, floating damage numbers and callouts (spec 5.6). Pure data + small draw helpers.

/** @typedef {{ text: string, x: number, y: number, age: number, life: number, color: string, big?: boolean }} Floater */

/** @param {Floater[]} list @param {number} dt */
export function ageFloaters(list, dt) {
  for (const f of list) f.age += dt;
  return list.filter((f) => f.age < f.life);
}

/** @param {CanvasRenderingContext2D} ctx @param {Floater[]} list */
export function drawFloaters(ctx, list) {
  ctx.textAlign = 'center';
  for (const f of list) {
    const k = f.age / f.life;
    ctx.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
    ctx.font = `${f.big ? 30 : 22}px "Pixelify Sans", monospace`;
    const y = f.y - k * 36;
    ctx.lineWidth = 5; ctx.strokeStyle = '#000'; ctx.strokeText(f.text, f.x, y);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, y);
  }
  ctx.globalAlpha = 1;
}

/** Shake offset in logical px: `power` decays to 0 over `life`. @param {number} power @param {number} age @param {number} life */
export function shakeOffset(power, age, life) {
  if (age >= life) return { x: 0, y: 0 };
  const k = 1 - age / life;
  return { x: Math.round(Math.sin(age * 90) * power * k), y: Math.round(Math.cos(age * 70) * power * k * 0.6) };
}

/** Floating text for a battle event, or null. @param {import('../core/sim.js').BattleEvent} e */
export function calloutFor(e) {
  switch (e.type) {
    case 'hit': return { text: `-${e.damage}`, color: '#ff6a5a', big: true };
    case 'armor': return { text: `ARMOR -${e.damage}`, color: '#f5c542' };
    case 'block': return { text: 'BLOCK', color: '#7ad0ff' };
    case 'parry': return { text: 'PARRY!', color: '#f5c542', big: true };
    case 'wallSplat': return { text: 'WALL SPLAT!', color: '#f0803c', big: true };
    case 'tech': return { text: 'TECH', color: '#efe3c8' };
    case 'guardBreak': return { text: 'GUARD BREAK', color: '#f0803c', big: true };
    case 'phase': return { text: e.text || 'ENRAGED', color: '#ff6a5a', big: true };
    case 'momentum': return { text: '+1 STA', color: '#f5c542' };
    case 'ko': return { text: 'KO!', color: '#ff6a5a', big: true };
    default: return null;
  }
}

/** @typedef {{ x: number, y: number, age: number, life: number, power: number }} Burst */

/** @param {Burst[]} list @param {number} dt */
export function ageBursts(list, dt) {
  for (const b of list) b.age += dt;
  return list.filter((b) => b.age < b.life);
}

/** A comic-style impact star: a white flash ring and radiating spikes, so a connecting hit cannot be missed. @param {CanvasRenderingContext2D} ctx @param {Burst[]} list */
export function drawBursts(ctx, list) {
  for (const b of list) {
    const k = b.age / b.life;
    const r = (16 + b.power * 7) * (0.4 + k * 0.9);
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.globalAlpha = 1 - k;
    ctx.fillStyle = '#fff6c8'; ctx.strokeStyle = '#ff9a2a'; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2, rr = i % 2 ? r * 0.55 : r;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
