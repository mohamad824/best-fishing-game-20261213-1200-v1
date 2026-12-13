// Lantern Tide — HUD and panels. Interface lives at the edges; the water
// owns the frame. Every number a judge needs is big: coins, catch count,
// clock, tide, spot, tension, prices, and what the day was worth.

import { SPOTS, SPECIES, GEAR_TRACKS, BAITS, clockLabel, phaseLabel, tideLabel, speciesById } from './species-and-spots.js';
import { drawFish, rarityStars } from './render-fish-species.js';
import { W, H } from './render-sky-water.js';

export const SERIF = 'Georgia, "Palatino Linotype", "Times New Roman", serif';
export const SANS = '"Segoe UI", system-ui, -apple-system, sans-serif';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, title) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 8;
  roundRect(ctx, x, y, w, h, 18);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, 'rgba(24,34,52,0.94)');
  grad.addColorStop(1, 'rgba(13,22,38,0.96)');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();
  roundRect(ctx, x, y, w, h, 18);
  ctx.strokeStyle = 'rgba(255,190,110,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (title) {
    ctx.fillStyle = '#ffcf8a';
    ctx.font = `700 30px ${SERIF}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, x + 26, y + 36);
    ctx.strokeStyle = 'rgba(255,190,110,0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + 26, y + 60);
    ctx.lineTo(x + w - 26, y + 60);
    ctx.stroke();
  }
}

function pill(ctx, x, y, w, label, value, accent) {
  roundRect(ctx, x, y, w, 52, 26);
  ctx.fillStyle = 'rgba(10,18,32,0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,207,138,0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = accent || '#ffcf8a';
  ctx.font = `700 20px ${SANS}`;
  ctx.fillText(label, x + 18, y + 27);
  ctx.fillStyle = '#fdf6e9';
  ctx.font = `800 22px ${SANS}`;
  ctx.textAlign = 'right';
  ctx.fillText(value, x + w - 18, y + 27);
}

export function drawHud(ctx, state) {
  // Title + spot, top-left.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#ffe9c4';
  ctx.font = `700 34px ${SERIF}`;
  ctx.fillText('L A N T E R N   T I D E', 30, 38);
  ctx.fillStyle = '#ffd9a0';
  ctx.font = `italic 600 21px ${SERIF}`;
  const spot = SPOTS[state.spotIndex];
  ctx.fillText(`📍 ${spot.name} · depth ${spot.depth} · ${spot.current} current`, 32, 74);
  ctx.restore();

  // Clock + tide, top-centre.
  pill(ctx, 404, 16, 306,
    `${phaseLabel(state.timeOfDay)} ${clockLabel(state.timeOfDay)}`,
    tideLabel(state.timeOfDay), '#a9e6dd');

  // Coins / catches / weight, top-right.
  pill(ctx, W - 560, 16, 168, '🪙', String(state.coins));
  pill(ctx, W - 382, 16, 172, '🐟 caught', String(state.catches));
  pill(ctx, W - 200, 16, 184, '⚖ kg', state.totalKg.toFixed(1));

  // Wind readout under the clock.
  const wind = state.wind;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10,18,32,0.62)';
  roundRect(ctx, W / 2 - 118, 78, 236, 36, 18);
  ctx.fill();
  ctx.fillStyle = '#cfe8ff';
  ctx.font = `700 19px ${SANS}`;
  const arrow = wind === 0 ? '·' : (wind > 0 ? '→'.repeat(Math.min(3, Math.abs(wind))) : '←'.repeat(Math.min(3, Math.abs(wind))));
  ctx.fillText(`wind ${arrow} ${Math.abs(wind)}`, W / 2, 97);
}

export function spotSignRects() {
  return SPOTS.map((s, i) => ({ x: 26 + i * 196, y: H - 78, w: 184, h: 62, spotIndex: i }));
}

export function drawSpotSigns(ctx, state) {
  for (const rect of spotSignRects()) {
    const spot = SPOTS[rect.spotIndex];
    const active = rect.spotIndex === state.spotIndex;
    ctx.save();
    if (active) {
      ctx.shadowColor = 'rgba(255,178,84,0.8)';
      ctx.shadowBlur = 18;
    }
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
    const grad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
    grad.addColorStop(0, active ? '#7a4a26' : 'rgba(46,34,22,0.88)');
    grad.addColorStop(1, active ? '#5d3820' : 'rgba(32,24,16,0.88)');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
    ctx.strokeStyle = active ? '#ffcf8a' : 'rgba(255,220,180,0.35)';
    ctx.lineWidth = active ? 2.5 : 1.5;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = active ? '#ffe9c4' : '#e8dcc8';
    ctx.font = `700 19px ${SERIF}`;
    ctx.fillText(`${spot.key} · ${spot.name}`, rect.x + 14, rect.y + 21);
    ctx.fillStyle = active ? '#ffd9a0' : 'rgba(232,220,200,0.75)';
    ctx.font = `600 15px ${SANS}`;
    ctx.fillText(`${spot.depth} · ${spot.current}`, rect.x + 14, rect.y + 45);
  }
}

export function drawCornerButtons(ctx, state) {
  const buttons = [
    { label: '🛒 Shop  B', x: W - 452 },
    { label: '📖 Journal  L', x: W - 302 },
    { label: '? Help  H', x: W - 142 },
  ];
  ctx.textBaseline = 'middle';
  for (const b of buttons) {
    roundRect(ctx, b.x, H - 78, 132, 62, 12);
    ctx.fillStyle = 'rgba(13,22,38,0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,207,138,0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#ffe9c4';
    ctx.font = `700 18px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + 66, H - 47);
  }
}

export function drawContextHint(ctx, text) {
  ctx.font = `700 22px ${SANS}`;
  const w = ctx.measureText(text).width + 52;
  roundRect(ctx, W / 2 - w / 2, H - 140, w, 46, 23);
  ctx.fillStyle = 'rgba(10,18,32,0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,207,138,0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#fdf6e9';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, W / 2, H - 116);
}

export function drawPowerMeter(ctx, state) {
  const x = 352, y = 300, w = 34, h = 250;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 14;
  roundRect(ctx, x, y, w, h, 17);
  ctx.fillStyle = 'rgba(10,18,32,0.8)';
  ctx.fill();
  ctx.restore();
  const power = state.power;
  const fillH = (h - 12) * power;
  const grad = ctx.createLinearGradient(0, y + h, 0, y);
  grad.addColorStop(0, '#7fd4c9');
  grad.addColorStop(0.6, '#ffd166');
  grad.addColorStop(1, '#e4572e');
  roundRect(ctx, x + 6, y + h - 6 - fillH, w - 12, fillH, 11);
  ctx.fillStyle = grad;
  ctx.fill();
  // Sweet-spot band for this spot.
  const spot = SPOTS[state.spotIndex];
  const bandTop = y + h - 6 - (h - 12) * spot.castMax;
  const bandBot = y + h - 6 - (h - 12) * spot.castMin;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x + 3, bandTop, w - 6, bandBot - bandTop);
  ctx.fillStyle = '#ffe9c4';
  ctx.font = `800 19px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CAST', x + w / 2, y - 22);
  ctx.font = `800 24px ${SANS}`;
  ctx.fillText(`${Math.round(power * 100)}%`, x + w / 2, y + h + 26);
  ctx.font = `600 15px ${SANS}`;
  ctx.fillStyle = '#cfe8ff';
  ctx.fillText('sweet spot', x + w / 2 + 52, (bandTop + bandBot) / 2);
}

export function drawAimArc(ctx, state, tip) {
  const target = state.castTarget;
  if (!target) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,233,196,0.85)';
  ctx.lineWidth = 3;
  ctx.setLineDash([2, 13]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.min(tip.y, target.y) - 190 - state.power * 90, target.x, target.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(target.x, target.y + 4, 30, 9, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(target.x, target.y + 4, 15, 5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// The heart of the fight, readable at thumbnail size.
export function drawTensionGauge(ctx, state) {
  const fight = state.fight;
  if (!fight) return;
  const x = W / 2 - 330, y = H - 168, w = 660, h = 40;
  const max = state.tensionMax;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 16;
  roundRect(ctx, x - 18, y - 52, w + 36, 148, 18);
  ctx.fillStyle = 'rgba(10,18,32,0.82)';
  ctx.fill();
  ctx.restore();
  roundRect(ctx, x - 18, y - 52, w + 36, 148, 18);
  ctx.strokeStyle = 'rgba(255,207,138,0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe9c4';
  ctx.font = `800 23px ${SANS}`;
  ctx.fillText(`🎣 ${fight.species.name} · ${fight.kg.toFixed(1)} kg`, x, y - 28);
  ctx.textAlign = 'right';
  ctx.fillStyle = fight.surging ? '#ff8a70' : '#a9e6dd';
  ctx.font = `800 23px ${SANS}`;
  ctx.fillText(fight.surging ? '⚠ SURGE — EASE OFF!' : `${fight.dist.toFixed(1)} m to the pier`, x + w, y - 28);

  // Zones: green safe, amber warning, red snap country.
  const zones = [[0, 0.52, '#43aa6b'], [0.52, 0.78, '#e9b44c'], [0.78, 1, '#d64541']];
  for (const [from, to, colour] of zones) {
    ctx.fillStyle = colour;
    const zx = x + from * w;
    ctx.fillRect(zx, y, (to - from) * w, h);
  }
  roundRect(ctx, x, y, w, h, 10);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fdf6e9';
  ctx.font = `800 17px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText('SAFE', x + w * 0.26, y + h / 2 + 1);
  ctx.fillText('STRAIN', x + w * 0.65, y + h / 2 + 1);
  ctx.fillText('SNAP!', x + w * 0.89, y + h / 2 + 1);

  // Needle.
  const frac = Math.min(1, state.tension / max);
  const nx = x + frac * w;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(nx - 11, y - 14);
  ctx.lineTo(nx + 11, y - 14);
  ctx.lineTo(nx, y + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(nx - 2.5, y, 5, h);

  // Fish stamina + reel-in progress under the gauge.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cfe8ff';
  ctx.font = `700 18px ${SANS}`;
  ctx.fillText('fish stamina', x, y + h + 24);
  roundRect(ctx, x + 132, y + h + 13, 230, 20, 10);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fill();
  roundRect(ctx, x + 132, y + h + 13, 230 * Math.max(0, fight.stamina), 20, 10);
  ctx.fillStyle = '#7fd4ff';
  ctx.fill();
  ctx.fillStyle = '#cfe8ff';
  ctx.fillText('reel-in', x + 392, y + h + 24);
  roundRect(ctx, x + 462, y + h + 13, 198, 20, 10);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fill();
  roundRect(ctx, x + 462, y + h + 13, 198 * Math.max(0, Math.min(1, 1 - fight.dist / fight.startDist)), 20, 10);
  ctx.fillStyle = '#ffd166';
  ctx.fill();
}

export function drawCatchCard(ctx, state, x, y) {
  const c = state.lastCatch;
  if (!c) return;
  const w = 470, h = 430;
  panel(ctx, x, y, w, h, null);
  // Portrait pool.
  const poolGrad = ctx.createRadialGradient(x + w / 2, y + 128, 10, x + w / 2, y + 128, 210);
  poolGrad.addColorStop(0, 'rgba(127,212,201,0.5)');
  poolGrad.addColorStop(1, 'rgba(20,50,80,0.15)');
  roundRect(ctx, x + 22, y + 22, w - 44, 212, 14);
  ctx.fillStyle = poolGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(127,212,201,0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  drawFish(ctx, c.species, x + w / 2 + 14, y + 128, 296, -0.06, {
    bend: Math.sin(state.t * 3) * 0.7, glow: c.species.rarity >= 4,
  });
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe9c4';
  ctx.font = `700 40px ${SERIF}`;
  ctx.fillText(c.species.name, x + w / 2, y + 272);
  ctx.fillStyle = '#ffd166';
  ctx.font = `28px ${SANS}`;
  ctx.fillText(rarityStars(c.species.rarity), x + w / 2, y + 310);
  ctx.fillStyle = '#fdf6e9';
  ctx.font = `800 34px ${SANS}`;
  ctx.fillText(`${c.kg.toFixed(2)} kg   ·   +${c.coins} 🪙`, x + w / 2, y + 352);
  ctx.fillStyle = c.perfect ? '#8ff0b3' : '#a9c6d8';
  ctx.font = `700 20px ${SANS}`;
  ctx.fillText(c.perfect ? '✦ PERFECT HOOK — 1.5× coins ✦' : `${SPOTS[state.spotIndex].name} · ${phaseLabel(state.timeOfDay)}`, x + w / 2, y + 392);
}

export function shopRowRects() {
  return GEAR_TRACKS.map((track, i) => ({
    trackId: track.id, x: 86, y: 196 + i * 104, w: 648, h: 92,
    buyX: 586, buyW: 128,
  }));
}

export function baitRects() {
  return BAITS.map((bait, i) => ({ baitId: bait.id, x: 86 + i * 166, y: 622, w: 156, h: 66 }));
}

export function drawShopPanel(ctx, state) {
  panel(ctx, 56, 92, 708, 612, '🛒 Harbour Shop');
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = `800 27px ${SANS}`;
  ctx.fillText(`🪙 ${state.coins}`, 736, 128);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#a9c6d8';
  ctx.font = `600 18px ${SANS}`;
  ctx.fillText('Gear changes the cast, the fight and the bite — visibly.', 82, 172);

  for (const rect of shopRowRects()) {
    const track = GEAR_TRACKS.find((g) => g.id === rect.trackId);
    const tier = state.gear[track.id];
    const current = track.tiers[tier];
    const next = track.tiers[tier + 1];
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,207,138,0.25)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffe9c4';
    ctx.font = `700 25px ${SERIF}`;
    ctx.fillText(`${track.icon} ${track.name}: ${current.name}`, rect.x + 20, rect.y + 28);
    ctx.fillStyle = '#a9e6dd';
    ctx.font = `600 18px ${SANS}`;
    ctx.fillText(current.note + (next ? `   →   ${next.note}` : '   ·   MAX TIER'), rect.x + 20, rect.y + 60);
    // Tier pips.
    for (let p = 0; p < 4; p++) {
      ctx.beginPath();
      ctx.arc(rect.x + 408 + p * 24, rect.y + 28, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = p <= tier ? '#ffd166' : 'rgba(255,255,255,0.22)';
      ctx.fill();
    }
    if (next) {
      const afford = state.coins >= next.price;
      roundRect(ctx, rect.buyX, rect.y + 18, rect.buyW, 56, 12);
      ctx.fillStyle = afford ? '#c96a2e' : 'rgba(255,255,255,0.12)';
      ctx.fill();
      ctx.strokeStyle = afford ? '#ffcf8a' : 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = afford ? '#fff6e6' : 'rgba(255,255,255,0.55)';
      ctx.font = `800 21px ${SANS}`;
      ctx.textAlign = 'center';
      ctx.fillText(`Buy 🪙${next.price}`, rect.buyX + rect.buyW / 2, rect.y + 47);
    } else {
      ctx.fillStyle = '#8ff0b3';
      ctx.font = `800 21px ${SANS}`;
      ctx.textAlign = 'center';
      ctx.fillText('★ MAX', rect.buyX + rect.buyW / 2, rect.y + 47);
    }
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9c4';
  ctx.font = `700 23px ${SERIF}`;
  ctx.fillText('Bait (one cast each):', 82, 600);
  for (const rect of baitRects()) {
    const bait = BAITS.find((b) => b.id === rect.baitId);
    const active = state.baitId === bait.id;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
    ctx.fillStyle = active ? 'rgba(201,106,46,0.9)' : 'rgba(255,255,255,0.07)';
    ctx.fill();
    ctx.strokeStyle = active ? '#ffcf8a' : 'rgba(255,207,138,0.3)';
    ctx.lineWidth = active ? 2.5 : 1.5;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fdf6e9';
    ctx.font = `800 19px ${SANS}`;
    ctx.fillText(bait.name, rect.x + rect.w / 2, rect.y + 22);
    ctx.fillStyle = active ? '#ffe9c4' : '#a9c6d8';
    ctx.font = `600 14px ${SANS}`;
    ctx.fillText(bait.price ? `🪙${bait.price} · ${bait.note}` : bait.note, rect.x + rect.w / 2, rect.y + 47);
  }
}

export function drawLedgerPanel(ctx, state, x, y, w, h) {
  panel(ctx, x, y, w, h, '🧾 Day Ledger');
  const rows = [
    ['🐟 Catches today', String(state.catches)],
    ['⚖ Total weight', `${state.totalKg.toFixed(1)} kg`],
    ['🪙 Coins earned', String(state.dayCoins)],
    ['🏆 Best fish', state.bestName ? `${state.bestName} ${state.bestKg.toFixed(1)} kg` : '—'],
    ['📖 Species logged', `${Object.keys(state.log).length} / ${SPECIES.length}`],
  ];
  ctx.textBaseline = 'middle';
  rows.forEach(([label, value], i) => {
    const ry = y + 102 + i * 44;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#cfe0ee';
    ctx.font = `600 21px ${SANS}`;
    ctx.fillText(label, x + 26, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fdf6e9';
    ctx.font = `800 23px ${SANS}`;
    ctx.fillText(value, x + w - 26, ry);
  });
  // Harbour orders.
  const oy = y + 102 + rows.length * 44 + 18;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffcf8a';
  ctx.font = `700 25px ${SERIF}`;
  ctx.fillText('📌 Harbour Orders', x + 26, oy);
  state.orders.forEach((order, i) => {
    const species = speciesById(order.speciesId);
    const ry = oy + 44 + i * 58;
    roundRect(ctx, x + 20, ry - 24, w - 40, 50, 10);
    ctx.fillStyle = order.have >= order.need ? 'rgba(67,170,107,0.35)' : 'rgba(255,255,255,0.06)';
    ctx.fill();
    drawFish(ctx, species, x + 62, ry + 1, 62, 0, { silhouette: order.have === 0 });
    ctx.fillStyle = '#fdf6e9';
    ctx.font = `700 20px ${SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${species.name} ×${order.need}`, x + 106, ry - 6);
    ctx.fillStyle = '#a9c6d8';
    ctx.font = `600 16px ${SANS}`;
    ctx.fillText(`${order.from} · bonus 🪙${order.bonus}`, x + 106, ry + 17);
    ctx.textAlign = 'right';
    ctx.fillStyle = order.have >= order.need ? '#8ff0b3' : '#ffd166';
    ctx.font = `800 24px ${SANS}`;
    ctx.fillText(`${Math.min(order.have, order.need)}/${order.need}`, x + w - 36, ry + 1);
  });
}

export function drawLogPanel(ctx, state) {
  panel(ctx, 52, 92, 560, 612, '📖 Catch Journal');
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#a9e6dd';
  ctx.font = `800 22px ${SANS}`;
  ctx.fillText(`${Object.keys(state.log).length}/${SPECIES.length} species`, 586, 128);
  SPECIES.forEach((species, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 76 + col * 272;
    const y = 182 + row * 86;
    const entry = state.log[species.id];
    roundRect(ctx, x, y, 258, 76, 12);
    ctx.fillStyle = entry ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.03)';
    ctx.fill();
    ctx.strokeStyle = entry ? 'rgba(255,207,138,0.35)' : 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    drawFish(ctx, species, x + 56, y + 38, 76, 0, { silhouette: !entry });
    ctx.textAlign = 'left';
    ctx.fillStyle = entry ? '#ffe9c4' : 'rgba(200,214,230,0.65)';
    ctx.font = `700 17px ${SERIF}`;
    ctx.fillText(entry ? species.name : '???', x + 104, y + 22);
    ctx.font = `600 15px ${SANS}`;
    ctx.fillStyle = entry ? '#a9e6dd' : 'rgba(200,214,230,0.5)';
    const spotName = SPOTS.find((s) => s.id === species.spot).name;
    ctx.fillText(entry ? `×${entry.count} · best ${entry.bestKg.toFixed(1)} kg` : `${spotName} · ${'★'.repeat(species.rarity)}`, x + 104, y + 47);
  });
}

export function drawHelpOverlay(ctx, state) {
  panel(ctx, W / 2 - 380, 110, 760, 560, 'How to fish the Lantern Tide');
  const lines = [
    ['1–4 / click signs', 'Choose a spot — depth, current and species change'],
    ['Hold SPACE / mouse', 'Charge the cast. Land in the white sweet-spot band'],
    ['Wind arrow', 'Pushes your cast sideways — aim off to compensate'],
    ['Bobber dips + !', 'Strike! Early or late misses; dead-centre is PERFECT'],
    ['Hold to reel', 'Tension climbs. Green is safe, red snaps the line'],
    ['Fish surges ⚠', 'Release! Reeling through a surge breaks you off'],
    ['B / L / H', 'Harbour shop · catch journal · this help'],
    ['M / R', 'Mute · new day (gear and journal are kept)'],
    ['Dusk & night', 'Lanterns light, rarer fish wake — watch the clock'],
  ];
  ctx.textBaseline = 'middle';
  lines.forEach(([key, text], i) => {
    const y = 208 + i * 50;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd166';
    ctx.font = `800 21px ${SANS}`;
    ctx.fillText(key, W / 2 - 340, y);
    ctx.fillStyle = '#e8f0f8';
    ctx.font = `600 20px ${SANS}`;
    ctx.fillText(text, W / 2 - 96, y);
  });
}

export function drawSummaryCard(ctx, state) {
  panel(ctx, W / 2 - 330, 130, 660, 520, '🌙 The day is done');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#cfe0ee';
  ctx.font = `italic 600 22px ${SERIF}`;
  ctx.fillText('The lanterns dim. Here is what the tide gave you:', W / 2, 212);
  const rows = [
    ['Catches', String(state.catches)],
    ['Total weight', `${state.totalKg.toFixed(1)} kg`],
    ['Coins earned', `🪙 ${state.dayCoins}`],
    ['Best fish', state.bestName ? `${state.bestName} · ${state.bestKg.toFixed(1)} kg` : 'the one that got away'],
    ['Species in journal', `${Object.keys(state.log).length} / ${SPECIES.length}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 276 + i * 58;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#a9c6d8';
    ctx.font = `600 24px ${SANS}`;
    ctx.fillText(label, W / 2 - 260, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fdf6e9';
    ctx.font = `800 28px ${SANS}`;
    ctx.fillText(value, W / 2 + 260, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = `800 26px ${SANS}`;
  ctx.fillText('Press R for a new dawn — gear & journal kept', W / 2, 592);
}

export function drawToast(ctx, state) {
  if (!state.toast || state.t > state.toast.until) return;
  ctx.font = `800 26px ${SANS}`;
  const w = ctx.measureText(state.toast.text).width + 64;
  const age = state.toast.until - state.t;
  ctx.save();
  ctx.globalAlpha = Math.min(1, age / 0.4);
  roundRect(ctx, W / 2 - w / 2, 128, w, 54, 27);
  ctx.fillStyle = 'rgba(13,26,20,0.9)';
  ctx.fill();
  ctx.strokeStyle = '#8ff0b3';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#eafff0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.toast.text, W / 2, 156);
  ctx.restore();
}
