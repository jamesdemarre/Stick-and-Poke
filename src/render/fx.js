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
    case 'ringOut': return { text: 'RING-OUT!', color: '#ff3030', big: true };
    case 'hook': return { text: 'GRAPPLED!', color: '#7ad0ff', big: true };
    case 'pitFall': return { text: `PIT -${e.damage}`, color: '#c08040' };
    case 'wallCrack': return { text: e.left > 0 ? `CRACK ${e.left}` : 'WALL BREAKS!', color: '#e0b080', big: e.left <= 0 };
    case 'wallSplat': return { text: 'WALL SPLAT!', color: '#f0803c', big: true };
    case 'tech': return { text: 'TECH', color: '#efe3c8' };
    case 'guardBreak': return { text: 'GUARD BREAK', color: '#f0803c', big: true };
    case 'phase': return { text: e.text || 'ENRAGED', color: '#ff6a5a', big: true };
    case 'hype': return { text: e.text || 'HYPE', color: '#ff7ad0' };
    case 'crate': return { text: 'SPONSOR CRATE!', color: '#f5c542' };
    case 'crateOpen': return { text: e.text || 'OPENED', color: '#f5c542' };
    case 'crateSmash': return { text: 'SMASHED', color: '#bbbbbb' };
    case 'punt': return { text: 'PUNT!', color: '#ffb02a' };
    case 'boring': return { text: 'BORING!', color: '#9a9ab0' };
    case 'trip': return { text: 'TRIPPED', color: '#ffffff' };
    case 'weaponBreak': return { text: 'BROKE!', color: '#ff8a5a' };
    case 'achievement': return { text: `ACHIEVEMENT: ${e.text}`, color: '#ffe070' };
    case 'summon': return { text: 'SUMMON', color: '#f5c542' };
    case 'dodge': return { text: 'SLIPPED', color: '#b9a8ff' };
    case 'cloak': return { text: 'DUSKCLOAK', color: '#9a86d8' };
    case 'dice': return { text: 'DICE', color: '#ffe9a0' };
    case 'snareSet': return { text: 'SNARE SET', color: '#c9a2ff' };
    case 'snare': return { text: `SNARED: ${e.text}`, color: '#c9a2ff', big: true };
    case 'snareCancel': return { text: 'WRAPPED!', color: '#c9a2ff' };
    case 'scarab': return { text: 'THE SCARAB STIRS!', color: '#ffe070', big: true };
    case 'guardianDown': return { text: 'GUARDIAN DOWN', color: '#ff8a5a' };
    case 'guardianHit': return { text: `BLOCKED -${e.damage}`, color: '#7ad0ff' };
    case 'offering': return { text: 'OFFERING', color: '#ffb02a' };
    case 'fizzle': return { text: 'FIZZLE', color: '#9a9ab0' };
    case 'pulse': return { text: 'PULSE', color: '#7ad0ff' };
    case 'revert': return { text: 'EXHAUSTED', color: '#ff8a5a' };
    case 'momentum': return { text: '+1 STA', color: '#f5c542' };
    case 'ko': return { text: 'KO!', color: '#ff6a5a', big: true };
    default: return null;
  }
}

/** @typedef {{ x: number, y: number, age: number, life: number, power: number, kind?: 'star'|'spark'|'ring'|'dust'|'flame' }} Burst */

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
    if (b.kind && b.kind !== 'star') { drawParticles(ctx, b, k); ctx.restore(); continue; }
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

/** Small particle effects: block sparks, a parry ring, dust and flames. Deterministic from the burst's own numbers (no Math.random). @param {CanvasRenderingContext2D} ctx @param {Burst} b @param {number} k */
function drawParticles(ctx, b, k) {
  const n = b.kind === 'dust' ? 7 : b.kind === 'flame' ? 6 : 9;
  if (b.kind === 'ring') {
    ctx.strokeStyle = '#f5c542'; ctx.lineWidth = 4 - k * 3;
    ctx.beginPath(); ctx.arc(0, 0, 14 + k * 46, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#fff6c8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 8 + k * 30, 0, 7); ctx.stroke();
    return;
  }
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (i % 2) * 0.3;
    if (b.kind === 'spark') {
      const r0 = 8 + k * 22, r1 = r0 + 10 - k * 6;
      ctx.strokeStyle = i % 2 ? '#7ad0ff' : '#ffffff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke();
    } else if (b.kind === 'dust') {
      const x = (i - n / 2) * 9 * (0.5 + k), y = -k * (12 + (i % 3) * 8);
      ctx.fillStyle = 'rgba(190,170,140,0.8)'; ctx.beginPath(); ctx.arc(x, y, 5 + k * 5, 0, 7); ctx.fill();
    } else {
      const x = (i - n / 2) * 8, y = -k * (18 + (i % 3) * 12);
      ctx.fillStyle = i % 2 ? '#ffb02a' : '#ff5a1a'; ctx.beginPath(); ctx.arc(x, y, 6 - k * 4, 0, 7); ctx.fill();
    }
  }
}
