// Lantern Tide — the estuary itself: sky, water, pier, angler, lanterns.
// One painterly layered scene whose palette slides dawn → day → dusk →
// night, so the clock the player reads in the HUD is visible in the light.

import { hexA } from './render-fish-species.js';

export const W = 1280;
export const H = 800;
export const HORIZON = 432;
export const PIER_DECK_Y = 486;

const PALETTES = [
  { t: 0.0, skyTop: '#3d4a7a', skyMid: '#c96f5a', skyLow: '#ffc98a', waterTop: '#7a6a7e', waterDeep: '#22344d', sun: '#ffd9a0', dark: 0.25 },
  { t: 0.35, skyTop: '#5aa7d6', skyMid: '#a8d4e6', skyLow: '#fdf0d0', waterTop: '#4d93a8', waterDeep: '#1d4e5e', sun: '#fff6d8', dark: 0.0 },
  { t: 0.62, skyTop: '#4a4a86', skyMid: '#d96f4e', skyLow: '#ffb36b', waterTop: '#6a5a7e', waterDeep: '#1c2c47', sun: '#ffbe78', dark: 0.35 },
  { t: 0.8, skyTop: '#1d2347', skyMid: '#4a3a6e', skyLow: '#c96a4e', waterTop: '#33415e', waterDeep: '#101c30', sun: '#ffb36b', dark: 0.75 },
  { t: 1.0, skyTop: '#0b1026', skyMid: '#1c2447', skyLow: '#33415e', waterTop: '#1c2c47', waterDeep: '#081222', sun: '#e8eefc', dark: 1.0 },
];

function lerp(a, b, t) { return a + (b - a) * t; }

function lerpHex(c1, c2, t) {
  const n1 = parseInt(c1.slice(1), 16);
  const n2 = parseInt(c2.slice(1), 16);
  const r = Math.round(lerp((n1 >> 16) & 255, (n2 >> 16) & 255, t));
  const g = Math.round(lerp((n1 >> 8) & 255, (n2 >> 8) & 255, t));
  const b = Math.round(lerp(n1 & 255, n2 & 255, t));
  return `rgb(${r},${g},${b})`;
}

export function paletteAt(timeOfDay) {
  let a = PALETTES[0], b = PALETTES[PALETTES.length - 1];
  for (let i = 0; i < PALETTES.length - 1; i++) {
    if (timeOfDay >= PALETTES[i].t && timeOfDay <= PALETTES[i + 1].t) {
      a = PALETTES[i]; b = PALETTES[i + 1]; break;
    }
  }
  const t = b.t === a.t ? 0 : (timeOfDay - a.t) / (b.t - a.t);
  const out = { dark: lerp(a.dark, b.dark, t) };
  for (const key of ['skyTop', 'skyMid', 'skyLow', 'waterTop', 'waterDeep', 'sun']) {
    out[key] = lerpHex(a[key], b[key], t);
  }
  return out;
}

// Deterministic scatter so reflections / stars never shimmer randomly.
function seeded(i) {
  let x = (i + 1) * 2654435761 % 4294967296;
  x ^= x >> 15; x = x * 2246822519 % 4294967296; x ^= x >> 13;
  return (x % 10000) / 10000;
}

export function rodTip(state) {
  const bend = state.rodBend || 0; // 0 relaxed, 1 fully loaded
  return {
    x: 452 - bend * 46 + Math.sin(state.t * 2.1) * bend * 3,
    y: 268 + bend * 96,
  };
}

function drawSky(ctx, state, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, HORIZON);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.55, pal.skyMid);
  grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, HORIZON + 2);

  // Stars fade in with darkness.
  if (pal.dark > 0.25) {
    for (let i = 0; i < 130; i++) {
      const x = seeded(i * 3) * W;
      const y = seeded(i * 3 + 1) * HORIZON * 0.72;
      const tw = 0.5 + 0.5 * Math.sin(state.t * 2 + i);
      ctx.fillStyle = `rgba(255,250,230,${(pal.dark - 0.2) * tw * 0.9})`;
      const r = seeded(i * 3 + 2) * 1.6 + 0.5;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Sun arcs across; after dusk the moon takes the same road.
  const sunT = Math.min(1, state.timeOfDay / 0.78);
  const sunX = 180 + sunT * 920;
  const sunY = HORIZON - 40 - Math.sin(sunT * Math.PI) * 270;
  if (state.timeOfDay < 0.82) {
    const glow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, 190);
    glow.addColorStop(0, hexA('#ffcf8a', 0.75));
    glow.addColorStop(0.35, hexA('#ff9e64', 0.32));
    glow.addColorStop(1, 'rgba(255,158,100,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
    ctx.fillStyle = pal.sun;
    ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  }
  if (state.timeOfDay > 0.66) {
    const moonT = (state.timeOfDay - 0.66) / 0.34;
    const mx = 1020 - moonT * 260;
    const my = 120 - moonT * 30;
    const glow = ctx.createRadialGradient(mx, my, 0, mx, my, 110);
    glow.addColorStop(0, 'rgba(220,232,255,0.5)');
    glow.addColorStop(1, 'rgba(220,232,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(mx - 120, my - 120, 240, 240);
    ctx.fillStyle = '#eef3ff';
    ctx.beginPath(); ctx.arc(mx, my, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(180,196,226,0.55)';
    for (const [dx, dy, r] of [[-8, -5, 6], [7, 8, 4.5], [10, -10, 3.5]]) {
      ctx.beginPath(); ctx.arc(mx + dx, my + dy, r, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Long dusk cloud bands catching the light.
  for (let i = 0; i < 6; i++) {
    const y = 54 + i * 52 + seeded(i * 11) * 26;
    const x = ((seeded(i * 7) * W + state.t * (4 + i)) % (W + 420)) - 210;
    const wdt = 240 + seeded(i * 13) * 320;
    ctx.fillStyle = pal.dark > 0.5 ? 'rgba(44,50,88,0.22)' : hexA('#ffffff', 0.13 - i * 0.01);
    for (let seg = 0; seg < 4; seg++) {
      ctx.beginPath();
      ctx.ellipse(x - wdt / 2 + seg * wdt / 3.4, y + Math.sin(seg * 2.1 + i) * 4,
        wdt / 4.6, 7 + seeded(i * 5 + seg) * 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = hexA('#ffb36b', 0.20 * (1 - pal.dark) + 0.08);
    ctx.beginPath();
    ctx.ellipse(x, y + 11, wdt / 2.15, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function ridge(ctx, baseY, amp, colour, seedBase, jag) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  for (let x = 0; x <= W; x += 32) {
    const y = baseY - amp * (0.45 + 0.55 * Math.abs(Math.sin(x * 0.004 + seedBase)) )
      - seeded(seedBase * 100 + x / 32) * jag;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, HORIZON + 4);
  ctx.lineTo(0, HORIZON + 4);
  ctx.closePath();
  ctx.fill();
}

function drawHillsAndTreeline(ctx, state, pal) {
  ridge(ctx, HORIZON - 6, 150, hexA('#3a4a7a', 0.55 + pal.dark * 0.3), 3, 26);
  ridge(ctx, HORIZON - 2, 92, hexA('#2c3a5e', 0.75 + pal.dark * 0.2), 7, 18);
  // Treeline silhouette with individual pine spikes.
  ctx.fillStyle = hexA('#16263a', 0.92);
  ctx.beginPath();
  ctx.moveTo(0, HORIZON + 4);
  for (let x = 0; x <= W; x += 14) {
    const hgt = 22 + seeded(x * 1.7) * 34 + Math.sin(x * 0.01) * 8;
    ctx.lineTo(x + 7, HORIZON - hgt);
    ctx.lineTo(x + 14, HORIZON + 2);
  }
  ctx.lineTo(W, HORIZON + 4);
  ctx.closePath();
  ctx.fill();
  // Mist bands drifting over the far shore.
  for (let i = 0; i < 3; i++) {
    const y = HORIZON - 26 + i * 20;
    const x = Math.sin(state.t * 0.05 + i * 2.2) * 60;
    const grad = ctx.createLinearGradient(0, y - 16, 0, y + 16);
    grad.addColorStop(0, 'rgba(255,240,220,0)');
    grad.addColorStop(0.5, `rgba(255,240,220,${0.13 + pal.dark * 0.08})`);
    grad.addColorStop(1, 'rgba(255,240,220,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - 80, y - 16, W + 160, 32);
  }
}

const LANTERNS = [
  { x: 560, y: 520, s: 1.0 }, { x: 760, y: 585, s: 1.25 }, { x: 1010, y: 535, s: 0.9 },
  { x: 1160, y: 640, s: 1.4 }, { x: 640, y: 680, s: 1.5 }, { x: 905, y: 705, s: 1.1 },
];

export function drawWater(ctx, state, pal) {
  const grad = ctx.createLinearGradient(0, HORIZON, 0, H);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(0.35, lerpHex('#2a5a72', '#12263f', pal.dark));
  grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, HORIZON, W, H - HORIZON);

  // Sun / moon glitter path.
  const sunT = Math.min(1, state.timeOfDay / 0.78);
  const glitterX = state.timeOfDay > 0.8 ? 900 : 180 + sunT * 920;
  for (let i = 0; i < 90; i++) {
    const row = seeded(i * 17);
    const y = HORIZON + 8 + row * (H - HORIZON - 30);
    const spread = 26 + row * 190;
    const x = glitterX + (seeded(i * 19) - 0.5) * spread * 2
      + Math.sin(state.t * 1.6 + i * 2.4) * 7;
    const len = 14 + seeded(i * 23) * 52 * (0.4 + row);
    const warm = state.timeOfDay > 0.8 ? '210,228,255' : '255,190,110';
    ctx.strokeStyle = `rgba(${warm},${0.10 + seeded(i * 29) * 0.30})`;
    ctx.lineWidth = 1.6 + row * 2.4;
    ctx.beginPath();
    ctx.moveTo(x - len / 2, y);
    ctx.lineTo(x + len / 2, y);
    ctx.stroke();
  }

  // General ripple strokes.
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 70; i++) {
    const x = seeded(i * 31) * W;
    const y = HORIZON + 14 + seeded(i * 37) * (H - HORIZON - 40);
    const len = 22 + seeded(i * 41) * 60;
    const drift = Math.sin(state.t * 0.9 + i * 1.7) * 10;
    ctx.strokeStyle = `rgba(210,240,240,${0.05 + seeded(i * 43) * 0.10})`;
    ctx.beginPath();
    ctx.moveTo(x + drift, y);
    ctx.quadraticCurveTo(x + drift + len / 2, y - 2.5, x + drift + len, y);
    ctx.stroke();
  }

  // Floating paper lanterns — they wake as the light falls.
  const lit = 0.25 + pal.dark * 0.75;
  for (const lan of LANTERNS) {
    const bobY = lan.y + Math.sin(state.t * 1.3 + lan.x) * 3;
    const bobX = lan.x + Math.sin(state.t * 0.4 + lan.y) * 6;
    if (lit > 0.3) {
      const glow = ctx.createRadialGradient(bobX, bobY, 0, bobX, bobY, 74 * lan.s);
      glow.addColorStop(0, `rgba(255,178,84,${0.5 * lit})`);
      glow.addColorStop(1, 'rgba(255,178,84,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(bobX - 80 * lan.s, bobY - 80 * lan.s, 160 * lan.s, 160 * lan.s);
      // Reflection column under the lantern.
      for (let i = 0; i < 7; i++) {
        const ry = bobY + 12 + i * 11;
        const rw = (10 + i * 5) * lan.s * (0.7 + seeded(lan.x + i) * 0.6);
        ctx.strokeStyle = `rgba(255,178,84,${0.34 * lit * (1 - i / 8)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(bobX - rw / 2 + Math.sin(state.t * 2 + i * 2) * 4, ry);
        ctx.lineTo(bobX + rw / 2, ry);
        ctx.stroke();
      }
    }
    ctx.fillStyle = `rgba(255,${Math.round(196 - pal.dark * 30)},110,${0.55 + lit * 0.45})`;
    ctx.beginPath();
    ctx.ellipse(bobX, bobY, 13 * lan.s, 10 * lan.s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(140,70,30,0.65)';
    ctx.lineWidth = 1.4;
    for (const off of [-0.55, 0, 0.55]) {
      ctx.beginPath();
      ctx.ellipse(bobX, bobY, Math.abs(off) * 13 * lan.s + 2, 10 * lan.s, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawSpotScenery(ctx, state, pal) {
  const spot = state.spotId;
  if (spot === 'shallows') {
    // Lily pads and pale sand bar.
    ctx.fillStyle = 'rgba(240,220,170,0.12)';
    ctx.beginPath();
    ctx.ellipse(820, 640, 330, 74, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 14; i++) {
      const x = 520 + seeded(i * 51) * 660;
      const y = 545 + seeded(i * 53) * 190;
      const r = 9 + seeded(i * 57) * 13;
      ctx.fillStyle = hexA('#3f7d4e', 0.78);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.arc(x, y, r, 0.5, Math.PI * 2 - 0.5);
      ctx.closePath();
      ctx.fill();
      if (i % 5 === 0) {
        ctx.fillStyle = '#ffb7c9';
        for (let p = 0; p < 5; p++) {
          const a = p / 5 * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(x + Math.cos(a) * 6, y - 4 + Math.sin(a) * 4, 6, 3.4, a, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  } else if (spot === 'pier') {
    // Drowned pier posts marching into the water, gull on the last one.
    for (let i = 0; i < 5; i++) {
      const x = 560 + i * 130;
      const top = 500 + i * 16;
      ctx.fillStyle = '#2a2118';
      ctx.fillRect(x, top, 17, 150);
      ctx.fillStyle = 'rgba(255,220,180,0.16)';
      ctx.fillRect(x, top, 4, 150);
      ctx.strokeStyle = 'rgba(220,240,240,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x + 8, top + 128, 34, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#eef2f5';
    ctx.beginPath();
    ctx.ellipse(1088, 548, 17, 9, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath(); ctx.arc(1102, 540, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2a65a';
    ctx.beginPath();
    ctx.moveTo(1108, 540); ctx.lineTo(1119, 543); ctx.lineTo(1108, 546);
    ctx.fill();
  } else if (spot === 'channel') {
    // Channel buoys with blinking lamps marking the deep water.
    for (const [x, y, s] of [[700, 560, 1], [980, 630, 1.3]]) {
      const bobY = y + Math.sin(state.t * 1.5 + x) * 4;
      ctx.fillStyle = '#c75146';
      ctx.beginPath();
      ctx.moveTo(x - 20 * s, bobY + 16 * s);
      ctx.lineTo(x + 20 * s, bobY + 16 * s);
      ctx.lineTo(x + 9 * s, bobY - 20 * s);
      ctx.lineTo(x - 9 * s, bobY - 20 * s);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f6f1e7';
      ctx.fillRect(x - 14 * s, bobY - 2 * s, 28 * s, 7 * s);
      const blink = (Math.sin(state.t * 2.6 + x) > 0.55) ? 1 : 0.15;
      const glow = ctx.createRadialGradient(x, bobY - 30 * s, 0, x, bobY - 30 * s, 46 * s);
      glow.addColorStop(0, `rgba(255,90,70,${0.75 * blink})`);
      glow.addColorStop(1, 'rgba(255,90,70,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 50 * s, bobY - 80 * s, 100 * s, 100 * s);
      ctx.fillStyle = `rgba(255,120,90,${blink})`;
      ctx.beginPath(); ctx.arc(x, bobY - 30 * s, 5.5 * s, 0, Math.PI * 2); ctx.fill();
    }
  } else if (spot === 'mangrove') {
    // Root arches on the right bank, leaves overhead.
    ctx.strokeStyle = '#241a12';
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const x = 1010 + i * 46;
      ctx.lineWidth = 13 - i;
      ctx.beginPath();
      ctx.moveTo(x + 90, 330);
      ctx.quadraticCurveTo(x + 26, 500, x - 14, 668);
      ctx.stroke();
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(x + 60, 430);
      ctx.quadraticCurveTo(x + 10, 540, x + 34, 690);
      ctx.stroke();
    }
    for (let i = 0; i < 26; i++) {
      const x = 980 + seeded(i * 61) * 300;
      const y = 268 + seeded(i * 67) * 130;
      ctx.fillStyle = hexA(i % 3 ? '#23452c' : '#2e5d3a', 0.9);
      ctx.beginPath();
      ctx.ellipse(x, y, 24 + seeded(i * 71) * 22, 12 + seeded(i * 73) * 9, seeded(i) - 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPierAndAngler(ctx, state, pal) {
  // Pier deck and posts.
  ctx.fillStyle = '#3a2a1c';
  ctx.fillRect(0, PIER_DECK_Y, 348, 16);
  ctx.fillStyle = '#4d3826';
  for (let x = 4; x < 348; x += 34) ctx.fillRect(x, PIER_DECK_Y, 30, 5);
  ctx.fillStyle = '#2a1e13';
  for (const x of [26, 128, 232, 322]) ctx.fillRect(x, PIER_DECK_Y + 14, 18, 210);
  ctx.strokeStyle = 'rgba(220,240,240,0.28)';
  ctx.lineWidth = 2;
  for (const x of [35, 137, 241, 331]) {
    ctx.beginPath();
    ctx.ellipse(x, PIER_DECK_Y + 96, 42, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Bucket and tackle box on the deck.
  ctx.fillStyle = '#8c4a32';
  ctx.beginPath();
  ctx.moveTo(96, PIER_DECK_Y - 30); ctx.lineTo(132, PIER_DECK_Y - 30);
  ctx.lineTo(126, PIER_DECK_Y); ctx.lineTo(102, PIER_DECK_Y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d7a52';
  ctx.fillRect(140, PIER_DECK_Y - 22, 44, 22);
  ctx.fillStyle = '#42563b';
  ctx.fillRect(140, PIER_DECK_Y - 22, 44, 6);

  // Lantern post — the namesake light.
  ctx.fillStyle = '#241a12';
  ctx.fillRect(52, 330, 9, PIER_DECK_Y - 330);
  ctx.fillRect(52, 330, 54, 8);
  const lit = 0.3 + pal.dark * 0.7;
  const lx = 102, ly = 362;
  const glow = ctx.createRadialGradient(lx, ly, 0, lx, ly, 150);
  glow.addColorStop(0, `rgba(255,186,92,${0.62 * lit})`);
  glow.addColorStop(0.4, `rgba(255,150,70,${0.24 * lit})`);
  glow.addColorStop(1, 'rgba(255,150,70,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lx - 155, ly - 155, 310, 310);
  ctx.strokeStyle = '#1c130c';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(98, 338); ctx.lineTo(lx, ly - 22); ctx.stroke();
  ctx.fillStyle = `rgba(255,${Math.round(214 - pal.dark * 24)},140,1)`;
  ctx.beginPath();
  ctx.ellipse(lx, ly, 19, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,80,35,0.8)';
  ctx.lineWidth = 2;
  for (const off of [-0.6, -0.3, 0, 0.3, 0.6]) {
    ctx.beginPath();
    ctx.ellipse(lx, ly, Math.abs(off) * 19 + 2, 24, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#1c130c';
  ctx.fillRect(lx - 11, ly - 29, 22, 7);
  ctx.fillRect(lx - 11, ly + 22, 22, 7);
  ctx.strokeStyle = '#c75146';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(lx, ly + 29); ctx.lineTo(lx, ly + 52); ctx.stroke();

  // The angler: oilskin coat, wide hat, leaning into the rod.
  const lean = (state.rodBend || 0) * 12;
  const hipX = 218 - lean * 0.4, hipY = PIER_DECK_Y - 62;
  const shoulderX = 238 + lean, shoulderY = PIER_DECK_Y - 128;
  ctx.strokeStyle = '#1e2a38';
  ctx.lineCap = 'round';
  ctx.lineWidth = 17;
  ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(202, PIER_DECK_Y - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hipX + 8, hipY); ctx.lineTo(246, PIER_DECK_Y - 4); ctx.stroke();
  // Coat body.
  ctx.fillStyle = '#b3542e';
  ctx.beginPath();
  ctx.moveTo(hipX - 24, hipY + 16);
  ctx.quadraticCurveTo(shoulderX - 26, shoulderY + 6, shoulderX - 8, shoulderY - 12);
  ctx.quadraticCurveTo(shoulderX + 22, shoulderY - 10, shoulderX + 24, shoulderY + 26);
  ctx.quadraticCurveTo(hipX + 30, hipY + 10, hipX + 26, hipY + 20);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,190,120,0.35)';
  ctx.beginPath();
  ctx.moveTo(shoulderX + 6, shoulderY - 8);
  ctx.quadraticCurveTo(shoulderX + 24, shoulderY + 26, hipX + 26, hipY + 18);
  ctx.lineTo(hipX + 12, hipY + 18);
  ctx.quadraticCurveTo(shoulderX + 8, shoulderY + 20, shoulderX - 2, shoulderY - 6);
  ctx.closePath(); ctx.fill();
  // Head and hat.
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(shoulderX + 4, shoulderY - 30, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#31435c';
  ctx.beginPath();
  ctx.ellipse(shoulderX + 6, shoulderY - 42, 31, 7, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(shoulderX + 2, shoulderY - 50, 17, 11, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2a65a';
  ctx.fillRect(shoulderX - 15, shoulderY - 46, 34, 5);

  // Arms to the rod handle, then the rod itself, bending with load.
  const tip = rodTip(state);
  const handle = { x: 262 + lean, y: PIER_DECK_Y - 104 };
  ctx.strokeStyle = '#9c4826';
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(shoulderX + 12, shoulderY + 8); ctx.lineTo(handle.x + 16, handle.y + 12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(shoulderX + 2, shoulderY + 20); ctx.lineTo(handle.x - 4, handle.y + 20); ctx.stroke();
  ctx.strokeStyle = '#2c1d12';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(handle.x - 34, handle.y + 26); ctx.lineTo(handle.x + 30, handle.y - 6); ctx.stroke();
  // Reel.
  ctx.fillStyle = '#c9a227';
  ctx.beginPath(); ctx.arc(handle.x + 2, handle.y + 22, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a5c14';
  ctx.beginPath(); ctx.arc(handle.x + 2, handle.y + 22, 5, 0, Math.PI * 2); ctx.fill();

  const bend = state.rodBend || 0;
  const rodBase = { x: handle.x + 26, y: handle.y - 4 };
  const rodCtrl = {
    x: lerp(rodBase.x, tip.x, 0.52),
    y: lerp(rodBase.y, tip.y, 0.52) - 44 + bend * 30,
  };
  ctx.strokeStyle = '#4d3826';
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(rodBase.x, rodBase.y);
  ctx.quadraticCurveTo(rodCtrl.x, rodCtrl.y, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,220,180,0.5)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(rodBase.x, rodBase.y - 3);
  ctx.quadraticCurveTo(rodCtrl.x, rodCtrl.y - 3, tip.x, tip.y - 2);
  ctx.stroke();
  // Line guides sitting on the rod curve.
  ctx.fillStyle = '#d8dee6';
  for (const tt of [0.38, 0.62, 0.84, 1]) {
    const gx = (1 - tt) * (1 - tt) * rodBase.x + 2 * (1 - tt) * tt * rodCtrl.x + tt * tt * tip.x;
    const gy = (1 - tt) * (1 - tt) * rodBase.y + 2 * (1 - tt) * tt * rodCtrl.y + tt * tt * tip.y;
    ctx.beginPath(); ctx.arc(gx, gy + 5, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  return tip;
}

function drawForegroundReeds(ctx, state, pal) {
  const sway = Math.sin(state.t * 1.1) * 5;
  for (let i = 0; i < 46; i++) {
    const side = i < 16 ? 0 : 1;
    const x = side ? 1080 + seeded(i * 83) * 200 : seeded(i * 83) * 130;
    const baseY = H + 6;
    const hgt = 120 + seeded(i * 89) * 190;
    const bendX = sway * (0.5 + seeded(i * 97)) + (side ? -14 : 14);
    ctx.strokeStyle = hexA(i % 4 ? '#1d3a2e' : '#2e5d3a', 0.95);
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + bendX * 0.4, baseY - hgt * 0.6, x + bendX, baseY - hgt);
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.fillStyle = '#5d4030';
      ctx.beginPath();
      ctx.ellipse(x + bendX, baseY - hgt - 14, 5, 20, bendX * 0.01, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Fireflies / dust motes drifting in the lantern light.
  const n = Math.round(10 + pal.dark * 34);
  for (let i = 0; i < n; i++) {
    const x = (seeded(i * 101) * W + Math.sin(state.t * 0.6 + i * 2.7) * 34 + W) % W;
    const y = 300 + seeded(i * 103) * 380 + Math.cos(state.t * 0.8 + i * 1.9) * 20;
    const pulse = 0.35 + 0.65 * Math.abs(Math.sin(state.t * 1.4 + i * 2.2));
    ctx.fillStyle = `rgba(255,224,150,${pulse * (0.25 + pal.dark * 0.65)})`;
    ctx.beginPath(); ctx.arc(x, y, 2.1, 0, Math.PI * 2); ctx.fill();
  }
}

// Fishing line from rod tip to a point; sag shrinks as tension rises and
// the line shudders when it is close to snapping.
export function drawFishingLine(ctx, state, tip, tx, ty) {
  const tension = state.tensionNorm || 0;
  const sag = (1 - tension) * 74;
  const shake = tension > 0.78 ? Math.sin(state.t * 46) * (tension - 0.78) * 22 : 0;
  const midX = (tip.x + tx) / 2 + shake;
  const midY = (tip.y + ty) / 2 + sag;
  ctx.strokeStyle = tension > 0.85 ? 'rgba(255,120,90,0.95)' : 'rgba(240,248,255,0.88)';
  ctx.lineWidth = tension > 0.6 ? 2.2 : 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY, tx, ty);
  ctx.stroke();
}

export function drawBobber(ctx, x, y, dip, t) {
  const bobY = y + Math.sin(t * 2.2) * 2.5 + dip * 13;
  ctx.strokeStyle = 'rgba(230,245,245,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 20 + Math.sin(t * 2.2) * 4, 5.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f6f1e7';
  ctx.beginPath(); ctx.arc(x, bobY, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e4572e';
  ctx.beginPath(); ctx.arc(x, bobY, 10, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(x - 1.8, bobY - 24, 3.6, 15);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(x, bobY - 26, 4.5, 0, Math.PI * 2); ctx.fill();
  return bobY - 26;
}

export function drawSceneBackdrop(ctx, state) {
  const pal = paletteAt(state.timeOfDay);
  drawSky(ctx, state, pal);
  drawHillsAndTreeline(ctx, state, pal);
  drawWater(ctx, state, pal);
  drawSpotScenery(ctx, state, pal);
  return pal;
}

export function drawSceneForeground(ctx, state, pal) {
  const tip = drawPierAndAngler(ctx, state, pal);
  drawForegroundReeds(ctx, state, pal);
  // Vignette to seat the poster.
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vig.addColorStop(0, 'rgba(6,10,20,0)');
  vig.addColorStop(1, 'rgba(6,10,20,0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
  return tip;
}
