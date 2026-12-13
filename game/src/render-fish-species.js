// Lantern Tide — every species drawn as itself: body plan, fins, pattern.
// drawFish() is used for the leaping fight fish, the catch-card portrait,
// the journal silhouettes and the soft shadows gliding under the surface.

// Body plans: half-height, tail size, snout pointiness (fractions of length).
const PLANS = {
  slim:     { h: 0.16, tail: 0.30, snout: 0.9, dorsal: 0.5 },
  deep:     { h: 0.30, tail: 0.26, snout: 0.45, dorsal: 0.85 },
  round:    { h: 0.27, tail: 0.34, snout: 0.3, dorsal: 0.55 },
  torpedo:  { h: 0.19, tail: 0.32, snout: 0.95, dorsal: 0.6 },
  catfish:  { h: 0.22, tail: 0.30, snout: 0.35, dorsal: 0.4 },
  pike:     { h: 0.17, tail: 0.28, snout: 1.25, dorsal: 0.45 },
  eel:      { h: 0.11, tail: 0.18, snout: 0.7, dorsal: 0.25 },
  sturgeon: { h: 0.21, tail: 0.40, snout: 1.05, dorsal: 0.7 },
};

function bodyPath(ctx, plan, L) {
  const h = plan.h * L;
  const snoutX = L * 0.5 + plan.snout * L * 0.06;
  ctx.beginPath();
  ctx.moveTo(-L * 0.5, 0);
  ctx.bezierCurveTo(-L * 0.28, -h * 1.15, L * 0.12, -h * 1.05, snoutX, -h * 0.12);
  ctx.bezierCurveTo(snoutX + L * 0.02, h * 0.18, L * 0.18, h * 0.95, -L * 0.1, h * 0.9);
  ctx.bezierCurveTo(-L * 0.32, h * 0.82, -L * 0.44, h * 0.4, -L * 0.5, 0);
  ctx.closePath();
}

function drawPattern(ctx, species, plan, L, seed) {
  const h = plan.h * L;
  ctx.save();
  bodyPath(ctx, plan, L);
  ctx.clip();
  // Belly light from below, back shade from above — cheap volume.
  const grad = ctx.createLinearGradient(0, -h, 0, h);
  grad.addColorStop(0, 'rgba(0,0,0,0.28)');
  grad.addColorStop(0.45, 'rgba(0,0,0,0)');
  grad.addColorStop(0.78, hexA(species.belly, 0.85));
  grad.addColorStop(1, hexA(species.belly, 1));
  ctx.fillStyle = grad;
  ctx.fillRect(-L * 0.55, -h * 1.3, L * 1.15, h * 2.6);

  const ink = 'rgba(18,28,38,0.55)';
  if (species.pattern === 'bars' || species.pattern === 'bands') {
    ctx.fillStyle = species.pattern === 'bands' ? 'rgba(255,235,210,0.5)' : ink;
    const n = species.pattern === 'bands' ? 4 : 6;
    for (let i = 0; i < n; i++) {
      const x = -L * 0.36 + i * (L * 0.72 / n);
      ctx.beginPath();
      ctx.moveTo(x, -h * 1.2);
      ctx.quadraticCurveTo(x + L * 0.05, 0, x, h * 1.2);
      ctx.lineTo(x + L * 0.045, h * 1.2);
      ctx.quadraticCurveTo(x + L * 0.09, 0, x + L * 0.045, -h * 1.2);
      ctx.fill();
    }
  } else if (species.pattern === 'stripe') {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(-L * 0.5, -h * 0.16, L, h * 0.3);
    ctx.fillStyle = ink;
    ctx.fillRect(-L * 0.5, h * 0.14, L, h * 0.09);
  } else if (species.pattern === 'spots') {
    ctx.fillStyle = 'rgba(20,30,45,0.5)';
    for (let i = 0; i < 26; i++) {
      const x = -L * 0.42 + frac(seed * (i + 3) * 1.37) * L * 0.84;
      const y = -h * 0.85 + frac(seed * (i + 7) * 2.11) * h * 1.3;
      ctx.beginPath();
      ctx.arc(x, y, L * (0.012 + frac(i * seed) * 0.02), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'patches') {
    ctx.fillStyle = species.fin;
    const blobs = [[-0.3, -0.3, 0.16], [0.02, 0.25, 0.2], [0.28, -0.35, 0.13], [-0.08, -0.55, 0.11]];
    for (const [bx, by, br] of blobs) {
      ctx.beginPath();
      ctx.ellipse(bx * L, by * h * 1.4, br * L, br * L * 0.72, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'diamonds') {
    ctx.strokeStyle = 'rgba(230,255,220,0.5)';
    ctx.lineWidth = Math.max(1.5, L * 0.008);
    for (let i = 0; i < 7; i++) {
      const x = -L * 0.38 + i * L * 0.12;
      ctx.beginPath();
      ctx.moveTo(x, -h * 0.55);
      ctx.lineTo(x + L * 0.05, 0);
      ctx.lineTo(x, h * 0.55);
      ctx.lineTo(x - L * 0.05, 0);
      ctx.closePath();
      ctx.stroke();
    }
  } else if (species.pattern === 'scales') {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = Math.max(1, L * 0.006);
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < 9; i++) {
        const x = -L * 0.4 + i * L * 0.1 + (row % 2) * L * 0.05;
        const y = -h * 0.6 + row * h * 0.42;
        ctx.beginPath();
        ctx.arc(x, y, L * 0.045, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  } else if (species.pattern === 'glowdots') {
    for (let i = 0; i < 12; i++) {
      const x = -L * 0.44 + i * L * 0.078;
      const y = Math.sin(i * 1.3) * h * 0.35;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, L * 0.05);
      glow.addColorStop(0, 'rgba(160,230,255,0.95)');
      glow.addColorStop(1, 'rgba(160,230,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, L * 0.05, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'armour') {
    ctx.fillStyle = 'rgba(255,244,190,0.5)';
    for (let i = 0; i < 8; i++) {
      const x = -L * 0.4 + i * L * 0.11;
      ctx.beginPath();
      ctx.moveTo(x, -h * 0.95);
      ctx.lineTo(x + L * 0.035, -h * 0.55);
      ctx.lineTo(x - L * 0.035, -h * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(x, 0, L * 0.02, h * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function hexA(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

function frac(x) { return x - Math.floor(x); }

// opts: { flip, silhouette, shadow, bend (tail wag -1..1), glow }
export function drawFish(ctx, species, x, y, length, angle, opts) {
  const o = opts || {};
  const plan = PLANS[species.shape] || PLANS.slim;
  const L = length;
  const h = plan.h * L;
  const bend = (o.bend || 0) * L * 0.10;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle || 0);
  if (o.flip) ctx.scale(-1, 1);
  if (o.glow) {
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, L * 0.85);
    glow.addColorStop(0, 'rgba(255,196,86,0.40)');
    glow.addColorStop(1, 'rgba(255,196,86,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, L * 0.85, 0, Math.PI * 2);
    ctx.fill();
  }
  const bodyColour = o.silhouette ? '#33506b' : species.body;
  const finColour = o.silhouette ? '#274058' : species.fin;

  // Tail fin, wagging with the swim bend.
  ctx.fillStyle = finColour;
  ctx.beginPath();
  ctx.moveTo(-L * 0.46, 0);
  ctx.quadraticCurveTo(-L * (0.46 + plan.tail * 0.7), -h * 1.5 + bend, -L * (0.46 + plan.tail), -h * 1.35 + bend * 1.4);
  ctx.quadraticCurveTo(-L * (0.52 + plan.tail * 0.55), bend, -L * (0.46 + plan.tail), h * 1.35 + bend * 1.4);
  ctx.quadraticCurveTo(-L * (0.46 + plan.tail * 0.7), h * 1.5 + bend, -L * 0.46, 0);
  ctx.fill();

  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-L * 0.22, -h * 0.92);
  ctx.quadraticCurveTo(L * 0.02, -h * (0.95 + plan.dorsal), L * 0.24, -h * 0.82);
  ctx.quadraticCurveTo(L * 0.02, -h * 0.62, -L * 0.22, -h * 0.92);
  ctx.fill();

  // Body.
  ctx.fillStyle = bodyColour;
  bodyPath(ctx, plan, L);
  ctx.fill();
  if (!o.silhouette) drawPattern(ctx, species, plan, L, species.id.length * 0.731);

  // Pectoral fin, swept back.
  ctx.fillStyle = finColour;
  ctx.beginPath();
  ctx.moveTo(L * 0.18, h * 0.35);
  ctx.quadraticCurveTo(L * 0.02, h * 1.25, -L * 0.14, h * 1.05);
  ctx.quadraticCurveTo(L * 0.02, h * 0.55, L * 0.18, h * 0.35);
  ctx.fill();

  // Gill curve.
  if (!o.silhouette) {
    ctx.strokeStyle = 'rgba(15,25,35,0.45)';
    ctx.lineWidth = Math.max(1.5, L * 0.01);
    ctx.beginPath();
    ctx.arc(L * 0.3, 0, h * 0.95, -1.1, 1.1);
    ctx.stroke();
  }

  // Catfish whiskers / sturgeon barbels.
  if (species.shape === 'catfish' || species.shape === 'sturgeon') {
    ctx.strokeStyle = o.silhouette ? '#16222f' : 'rgba(240,240,230,0.55)';
    ctx.lineWidth = Math.max(1.2, L * 0.007);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(L * 0.5, h * 0.22 * s);
      ctx.quadraticCurveTo(L * 0.64, h * 0.62 * s, L * 0.74, h * 0.4 * s);
      ctx.stroke();
    }
  }

  // Eye with a catchlight — the thing that makes it alive.
  if (!o.silhouette) {
    const ex = L * 0.38, ey = -h * 0.32, er = Math.max(2.5, L * 0.035);
    ctx.fillStyle = '#101820';
    ctx.beginPath();
    ctx.arc(ex, ey, er, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath();
    ctx.arc(ex + er * 0.35, ey - er * 0.35, er * 0.38, 0, Math.PI * 2);
    ctx.fill();
    // Mouth line.
    ctx.strokeStyle = 'rgba(15,25,35,0.6)';
    ctx.lineWidth = Math.max(1.5, L * 0.01);
    ctx.beginPath();
    ctx.moveTo(L * 0.52, h * 0.22);
    ctx.quadraticCurveTo(L * 0.42, h * 0.34, L * 0.34, h * 0.3);
    ctx.stroke();
  }
  ctx.restore();
}

// Soft underwater shadow of a cruising fish (no detail, just presence).
export function drawFishShadow(ctx, species, x, y, length, angle, flip, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.filter = 'blur(3px)';
  drawFish(ctx, species, x, y, length, angle, { flip, silhouette: true });
  ctx.restore();
}

export function rarityStars(rarity) {
  return '★'.repeat(rarity) + '☆'.repeat(5 - rarity);
}
