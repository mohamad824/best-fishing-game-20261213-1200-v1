// Lantern Tide — main loop, input, particles and scene staging.
// The hash scenes (#scene=cover etc.) pose real game state through the
// same code paths a player reaches, frozen at a poster moment.

import { SPOTS, SPECIES, speciesById, makeHarbourOrders } from './species-and-spots.js';
import {
  drawSceneBackdrop, drawSceneForeground, drawFishingLine, drawBobber, W, H,
} from './render-sky-water.js';
import { drawFish, drawFishShadow } from './render-fish-species.js';
import {
  drawHud, drawSpotSigns, drawCornerButtons, drawContextHint, drawPowerMeter,
  drawAimArc, drawTensionGauge, drawCatchCard, drawShopPanel, drawLedgerPanel,
  drawLogPanel, drawHelpOverlay, drawSummaryCard, drawToast, spotSignRects,
  shopRowRects, baitRects, SERIF, SANS,
} from './hud-and-panels.js';
import {
  beginCharge, updateCharge, releaseCast, updateCastFly, updateWaiting,
  strike, updateBiteWindow, rollHookedFish, rollWind, computeCastTarget,
} from './cast-and-bite.js';
import { startFight, updateFight, fishScreenLength, LINE_HEADROOM } from './reel-fight-tension.js';
import { buyGearTier, chooseBait } from './shop-and-orders.js';
import { recordCatch, settleOrdersAfterCatch, startNewDay, dayIsOver, advanceClock } from './catch-log-ledger.js';
import * as sfx from './audio-synth.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const state = {
  t: 0, timeOfDay: 0.06, spotIndex: 0, spotId: SPOTS[0].id,
  coins: 40, catches: 0, totalKg: 0, dayCoins: 0, bestKg: 0, bestName: '',
  gear: { rod: 0, reel: 0, line: 0, lure: 0 }, baitId: 'crumb',
  log: {}, orders: [], mode: 'aim', panel: null,
  wind: 1, power: 0, chargeDir: 1, aim: 0, castTarget: null, castQuality: 0,
  bobber: { x: 760, y: 590 }, bobberDip: 0, biteAt: 0, biteStart: 0, biteWindow: 0.95,
  nextNibble: 0, flyT: 0, flyFrom: { x: 452, y: 268 },
  fight: null, tension: 0, tensionMax: LINE_HEADROOM[0], tensionNorm: 0,
  rodBend: 0.08, lastCatch: null, toast: null, reeling: false,
  particles: [], shadows: [], frozen: false, reelClickAt: 0, cricketAt: 0,
  rand: mulberry32((Date.now() % 100000) + 7),
};
state.orders = makeHarbourOrders(state.rand, []);

function consumeBait() {
  if (state.baitId !== 'crumb') state.baitId = 'crumb';
}

function toast(text, seconds) {
  state.toast = { text, until: state.t + (seconds || 2.6) };
}

function spawnSplash(x, y, big) {
  const n = big ? 46 : 22;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (state.rand() - 0.5) * 1.7;
    const speed = (big ? 260 : 160) * (0.4 + state.rand());
    state.particles.push({
      type: 'drop', x, y,
      vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      life: 0.55 + state.rand() * 0.5, age: 0, r: 2.2 + state.rand() * 3.8,
    });
  }
  state.particles.push({ type: 'ring', x, y: y + 4, age: 0, life: 1.1, r: big ? 26 : 16 });
  state.particles.push({ type: 'ring', x, y: y + 4, age: -0.18, life: 1.1, r: big ? 14 : 9 });
}

function spawnSparks(x, y, colour) {
  for (let i = 0; i < 26; i++) {
    const a = state.rand() * Math.PI * 2;
    const speed = 60 + state.rand() * 190;
    state.particles.push({
      type: 'spark', x, y, colour,
      vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 60,
      life: 0.7 + state.rand() * 0.5, age: 0, r: 2 + state.rand() * 3,
    });
  }
}

function updateParticles(dt) {
  for (const p of state.particles) {
    p.age += dt;
    if (p.type === 'drop' || p.type === 'spark') {
      p.vy += (p.type === 'drop' ? 780 : 300) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }
  state.particles = state.particles.filter((p) => p.age < p.life);
}

function drawParticles() {
  for (const p of state.particles) {
    if (p.age < 0) continue;
    const frac = p.age / p.life;
    if (p.type === 'ring') {
      ctx.strokeStyle = `rgba(225,246,246,${0.55 * (1 - frac)})`;
      ctx.lineWidth = 3 * (1 - frac) + 1;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.r + frac * 68, (p.r + frac * 68) * 0.26, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.type === 'drop') {
      ctx.fillStyle = `rgba(225,246,255,${0.9 * (1 - frac)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = p.colour;
      ctx.globalAlpha = 1 - frac;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}

// Soft shadows of cruising fish under the surface, per spot.
function refreshShadows() {
  const spotId = SPOTS[state.spotIndex].id;
  const locals = SPECIES.filter((s) => s.spot === spotId);
  state.shadows = locals.map((species, i) => ({
    species,
    x: 520 + i * 190 + state.rand() * 80,
    y: 560 + (i % 3) * 62 + state.rand() * 26,
    speed: (14 + state.rand() * 22) * (i % 2 ? -1 : 1),
    len: 90 + state.rand() * 110,
    phase: state.rand() * 9,
  }));
}
refreshShadows();

function updateShadows(dt) {
  for (const s of state.shadows) {
    s.x += s.speed * dt;
    if (s.x > 1330) s.x = 400;
    if (s.x < 380) s.x = 1300;
  }
}

const events = {
  onCast() { sfx.soundCast(); },
  onPlip() { sfx.soundPlip(); },
  onSplash(x, y, big) { spawnSplash(x, y, big); sfx.soundSplash(big); },
  onNibble(x, y) {
    state.particles.push({ type: 'ring', x, y: y + 4, age: 0, life: 0.8, r: 8 });
  },
  onBite(x, y) { spawnSplash(x, y, false); sfx.soundBite(); },
  onMissed(msg) { toast(msg); consumeBait(); state.wind = rollWind(state.rand); },
  onSurgeWarn(x, y) {
    state.particles.push({ type: 'ring', x, y: Math.min(y + 30, 660), age: 0, life: 0.7, r: 20 });
  },
  onLeap(x, y) { spawnSplash(x, y, true); sfx.soundSplash(true); },
  onSnap() {
    sfx.soundSnap();
    toast('💥 The line snapped! Ease off during surges.');
    state.fight = null;
    state.mode = 'aim';
    state.tension = 0; state.tensionNorm = 0; state.rodBend = 0.08;
    consumeBait();
    state.wind = rollWind(state.rand);
  },
  onLanded() {
    const f = state.fight;
    const caught = recordCatch(state, f.species, f.kg, f.perfect);
    spawnSplash(430, 540, true);
    spawnSparks(430, 470, '#ffd166');
    sfx.soundSplash(true);
    sfx.soundCoin();
    if (caught.orderBonus > 0) {
      sfx.soundOrderDone();
      toast(`📌 Order complete! Bonus 🪙${caught.orderBonus}`, 3.4);
    }
    settleOrdersAfterCatch(state);
    state.fight = null;
    state.mode = 'catchcard';
    state.tension = 0; state.tensionNorm = 0; state.rodBend = 0.14;
    consumeBait();
    state.wind = rollWind(state.rand);
  },
};

function pressAction() {
  if (state.panel === 'summary') return;
  if (state.panel) { state.panel = null; return; }
  if (state.mode === 'aim') beginCharge(state);
  else if (state.mode === 'waiting' || state.mode === 'bite') {
    const result = strike(state);
    if (result === 'early') {
      toast('Too eager — you scared it off!');
      state.mode = 'aim';
      state.bobberDip = 0;
      state.wind = rollWind(state.rand);
    } else if (result === 'perfect' || result === 'hooked') {
      const { species, kg } = rollHookedFish(state);
      startFight(state, species, kg, result === 'perfect');
      sfx.soundHook();
      spawnSplash(state.bobber.x, state.bobber.y, true);
      if (result === 'perfect') toast('✦ PERFECT HOOK! ✦');
    }
  } else if (state.mode === 'catchcard') {
    state.mode = 'aim';
  } else if (state.mode === 'fight') {
    state.reeling = true;
  }
}

function releaseAction() {
  if (state.mode === 'charging') releaseCast(state, events);
  state.reeling = false;
}

function chooseSpot(index) {
  if (state.mode === 'fight' || state.mode === 'castfly') return;
  state.spotIndex = index;
  state.spotId = SPOTS[index].id;
  state.mode = 'aim';
  state.wind = rollWind(state.rand);
  refreshShadows();
  toast(`${SPOTS[index].name} — ${SPOTS[index].blurb}`, 3.2);
}

function togglePanel(name) {
  state.panel = state.panel === name ? null : name;
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    if (!e.repeat) pressAction();
    if (state.mode === 'fight') state.reeling = true;
    return;
  }
  const key = e.key.toLowerCase();
  if (key >= '1' && key <= '4') chooseSpot(Number(key) - 1);
  else if (key === 'b') togglePanel('shop');
  else if (key === 'l') togglePanel('log');
  else if (key === 'h') togglePanel('help');
  else if (key === 'm') { sfx.setMuted(!sfx.isMuted()); toast(sfx.isMuted() ? '🔇 Sound off' : '🔊 Sound on'); }
  else if (key === 'r') { startNewDay(state); state.wind = rollWind(state.rand); toast('🌅 A new dawn on the estuary'); }
  else if (key === 'escape') state.panel = null;
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') releaseAction();
});

function canvasPoint(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * (W / rect.width),
    y: (e.clientY - rect.top) * (H / rect.height),
  };
}

canvas.addEventListener('mousemove', (e) => {
  const p = canvasPoint(e);
  state.aim = Math.max(-1, Math.min(1, (p.y - 570) / 260));
  if (state.mode === 'charging') state.castTarget = computeCastTarget(state);
});

canvas.addEventListener('mousedown', (e) => {
  const p = canvasPoint(e);
  if (state.panel === 'shop') {
    for (const rect of shopRowRects()) {
      if (p.x >= rect.buyX && p.x <= rect.buyX + rect.buyW && p.y >= rect.y + 18 && p.y <= rect.y + 74) {
        const msg = buyGearTier(state, rect.trackId);
        if (msg) { toast(msg, 3); sfx.soundCoin(); }
        return;
      }
    }
    for (const rect of baitRects()) {
      if (p.x >= rect.x && p.x <= rect.x + rect.w && p.y >= rect.y && p.y <= rect.y + rect.h) {
        const msg = chooseBait(state, rect.baitId);
        if (msg) toast(msg, 3);
        return;
      }
    }
  }
  for (const rect of spotSignRects()) {
    if (p.x >= rect.x && p.x <= rect.x + rect.w && p.y >= rect.y && p.y <= rect.y + rect.h) {
      chooseSpot(rect.spotIndex);
      return;
    }
  }
  if (p.y >= H - 78 && p.x >= W - 452) {
    if (p.x < W - 312) togglePanel('shop');
    else if (p.x < W - 152) togglePanel('log');
    else togglePanel('help');
    return;
  }
  pressAction();
});
window.addEventListener('mouseup', releaseAction);
canvas.addEventListener('touchstart', (e) => { e.preventDefault(); pressAction(); }, { passive: false });
canvas.addEventListener('touchend', (e) => { e.preventDefault(); releaseAction(); }, { passive: false });

function update(dt) {
  if (state.frozen) return;
  state.t += dt;
  advanceClock(state, dt);
  if (dayIsOver(state) && (state.mode === 'aim' || state.mode === 'waiting')) {
    state.panel = 'summary';
    state.mode = 'aim';
  }
  updateParticles(dt);
  updateShadows(dt);
  if (state.panel) return;
  if (state.mode === 'charging') updateCharge(state, dt);
  else if (state.mode === 'castfly') updateCastFly(state, dt, events);
  else if (state.mode === 'waiting') updateWaiting(state, dt, events);
  else if (state.mode === 'bite') updateBiteWindow(state, events);
  else if (state.mode === 'fight') {
    updateFight(state, dt, state.reeling, events);
    if (state.reeling && state.t >= state.reelClickAt) {
      sfx.soundReelClick();
      state.reelClickAt = state.t + 0.09;
    }
  } else if (state.mode === 'aim') {
    state.rodBend += (0.08 - state.rodBend) * Math.min(1, dt * 3);
    state.tensionNorm = Math.max(0, state.tensionNorm - dt);
  }
  if (state.timeOfDay > 0.78 && state.t >= state.cricketAt) {
    sfx.soundNightCricket();
    state.cricketAt = state.t + 1.6 + state.rand() * 2.4;
  }
}

function drawBiteMarker() {
  const { x, y } = state.bobber;
  const pulse = (state.t * 1.6) % 1;
  ctx.strokeStyle = `rgba(255,209,102,${0.95 * (1 - pulse)})`;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 26 + pulse * 74, (26 + pulse * 74) * 0.3, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,233,196,0.95)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 34, 11, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#ffd166';
  ctx.font = `900 84px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', x, y - 92 + Math.sin(state.t * 9) * 5);
  ctx.restore();
  // Strike timing bar: hit the green centre for a perfect hook.
  const bx = x - 110, by = y - 168, bw = 220;
  ctx.fillStyle = 'rgba(10,18,32,0.85)';
  ctx.beginPath();
  ctx.roundRect(bx - 10, by - 32, bw + 20, 56, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,207,138,0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#e9b44c';
  ctx.fillRect(bx, by, bw, 16);
  ctx.fillStyle = '#43aa6b';
  ctx.fillRect(bx + bw * 0.29, by, bw * 0.32, 16);
  const elapsed = Math.min(1, (state.t - state.biteStart) / state.biteWindow);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(bx + elapsed * bw - 3, by - 5, 6, 26);
  ctx.fillStyle = '#ffe9c4';
  ctx.font = `800 19px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText('STRIKE in the green!', x, by - 16);
}

function drawSurgeArrow() {
  const f = state.fight;
  if (!f || (!f.surgeWarn && !f.surging)) return;
  const dir = f.surgeDir;
  const x = f.x + dir * 120;
  const y = Math.min(f.y, 620) - 74;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = f.surging ? '#ff6b4a' : '#ffd166';
  ctx.font = `900 54px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(dir > 0 ? '➤➤' : '➤➤', x, y);
  if (dir < 0) { ctx.translate(x * 2, 0); ctx.scale(-1, 1); ctx.fillText('➤➤', x, y); }
  ctx.font = `800 21px ${SANS}`;
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText(f.surging ? 'SURGE!' : 'about to run…', x, y + 42);
  ctx.restore();
}

function contextHint() {
  if (state.panel) return 'Click / B / L / H to close';
  switch (state.mode) {
    case 'aim': return 'Hold SPACE to charge your cast · 1–4 change spot';
    case 'charging': return 'Release in the white sweet-spot band!';
    case 'castfly': return '…';
    case 'waiting': return 'Watch the bobber… nibbles are not bites';
    case 'bite': return 'STRIKE! SPACE / click in the green!';
    case 'fight': return state.fight && state.fight.surging
      ? '⚠ SURGE — release to ease the line!'
      : 'Hold to reel · release when it surges';
    case 'catchcard': return 'SPACE / click to cast again';
    default: return '';
  }
}

function render() {
  const pal = drawSceneBackdrop(ctx, state);
  for (const s of state.shadows) {
    drawFishShadow(ctx, s.species, s.x, s.y + Math.sin(state.t + s.phase) * 7,
      s.len, Math.sin(state.t * 0.8 + s.phase) * 0.08, s.speed < 0, 0.34);
  }
  const tip = drawSceneForeground(ctx, state, pal);

  if (state.mode === 'charging') drawAimArc(ctx, state, tip);

  if (state.mode === 'castfly' || state.mode === 'waiting' || state.mode === 'bite') {
    drawFishingLine(ctx, state, tip, state.bobber.x, state.bobber.y - 24);
    drawBobber(ctx, state.bobber.x, state.bobber.y, state.bobberDip, state.t);
    if (state.mode === 'bite') drawBiteMarker();
  }

  if (state.mode === 'fight' && state.fight) {
    const f = state.fight;
    const len = fishScreenLength(f);
    const mouthX = f.x + Math.cos(f.angle) * len * 0.5 * (f.dir > 0 ? 1 : -1);
    const mouthY = f.y + Math.sin(f.angle) * len * 0.5 * (f.dir > 0 ? 1 : -1);
    drawFishingLine(ctx, state, tip, mouthX, mouthY);
    drawFish(ctx, f.species, f.x, f.y, len, f.angle, {
      flip: f.dir < 0,
      bend: Math.sin(state.t * 11) * 0.9,
      glow: f.species.rarity >= 4,
    });
    if (f.leapT >= 0) {
      ctx.strokeStyle = 'rgba(225,246,255,0.4)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 9; i++) {
        const dx = f.x - len * 0.28 + i * len * 0.07;
        ctx.beginPath();
        ctx.moveTo(dx, f.y + 30);
        ctx.lineTo(dx - 5, f.y + 52 + (i % 3) * 10);
        ctx.stroke();
      }
    }
    drawSurgeArrow();
  }

  drawParticles();
  if (state.mode === 'fight' && state.tensionNorm > 0.78) {
    const pulse = 0.16 + 0.14 * Math.sin(state.t * 10);
    const edge = ctx.createRadialGradient(W / 2, H / 2, H * 0.34, W / 2, H / 2, H * 0.82);
    edge.addColorStop(0, 'rgba(214,69,65,0)');
    edge.addColorStop(1, `rgba(214,69,65,${pulse})`);
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, W, H);
  }
  drawHud(ctx, state);
  drawSpotSigns(ctx, state);
  drawCornerButtons(ctx, state);
  if (state.mode === 'charging') drawPowerMeter(ctx, state);
  if (state.mode === 'fight') drawTensionGauge(ctx, state);
  const hint = contextHint();
  if (hint && state.mode !== 'fight' && !state.panel) drawContextHint(ctx, hint);

  if (state.panel === 'shop') {
    drawShopPanel(ctx, state);
    drawLedgerPanel(ctx, state, 792, 92, 432, 612);
  } else if (state.panel === 'log') {
    drawLogPanel(ctx, state);
    if (state.mode !== 'catchcard') drawLedgerPanel(ctx, state, 792, 92, 432, 612);
  } else if (state.panel === 'help') {
    drawHelpOverlay(ctx, state);
  } else if (state.panel === 'summary') {
    drawSummaryCard(ctx, state);
  }
  if (state.mode === 'catchcard') {
    drawCatchCard(ctx, state, state.panel === 'log' ? 700 : W / 2 - 235, 150);
  }
  drawToast(ctx, state);
}

// ---- Screenshot scene staging: real state, posed and frozen. ----
function seedLedger() {
  state.coins = 342;
  state.catches = 7;
  state.totalKg = 18.6;
  state.dayCoins = 286;
  state.bestKg = 6.4;
  state.bestName = 'Tide Pike';
  state.log = {
    'reed-perch': { count: 3, bestKg: 1.1 },
    'pier-bream': { count: 2, bestKg: 2.3 },
    'tide-pike': { count: 1, bestKg: 6.4 },
    'mangrove-snapper': { count: 1, bestKg: 3.2 },
    'lantern-koi': { count: 1, bestKg: 2.1 },
    'silver-dace': { count: 4, bestKg: 0.7 },
  };
  state.orders = [
    { speciesId: 'mangrove-snapper', need: 3, have: 2, bonus: 140, from: 'Mama Sari' },
    { speciesId: 'pier-bream', need: 4, have: 4, bonus: 79, from: 'Ferryman Jo' },
    { speciesId: 'moon-eel', need: 2, have: 0, bonus: 126, from: 'The Lantern Keeper' },
  ];
  state.gear = { rod: 2, reel: 1, line: 2, lure: 1 };
  state.tensionMax = LINE_HEADROOM[state.gear.line];
}

function stageScene(name) {
  state.rand = mulberry32(20261213);
  state.frozen = true;
  seedLedger();
  if (name === 'cover') {
    state.t = 14.2;
    state.timeOfDay = 0.72;
    state.spotIndex = 2; state.spotId = 'channel';
    refreshShadows();
    const species = speciesById('gilded-sturgeon');
    state.mode = 'fight';
    state.fight = {
      species, kg: 14.8, perfect: true, dist: 9.6, startDist: 24, stamina: 0.58,
      x: 905, y: 388, dir: 1, swimPhase: 2, surgeAt: 99, surgeWarn: false,
      surging: false, surgeEnds: 0, surgeDir: 1, leapT: 0.46, leapAt: 99,
      overTensionFor: 0, angle: -0.34,
    };
    state.tension = 104;
    state.tensionNorm = state.tension / state.tensionMax;
    state.rodBend = 0.92;
    state.wind = 2;
    spawnSplash(905, 562, true);
    spawnSplash(812, 568, false);
    for (const p of state.particles) p.age = p.life * 0.2;
  } else if (name === 'bite') {
    state.t = 9.7;
    state.timeOfDay = 0.10;
    state.spotIndex = 0; state.spotId = 'shallows';
    refreshShadows();
    state.mode = 'bite';
    state.bobber = { x: 830, y: 596 };
    state.bobberDip = 1;
    state.biteStart = state.t - 0.34;
    state.rodBend = 0.24;
    state.wind = -2;
    state.power = 0.52;
    spawnSplash(830, 596, false);
    for (const p of state.particles) p.age = p.life * 0.3;
  } else if (name === 'catch') {
    state.t = 21.4;
    state.timeOfDay = 0.68;
    state.spotIndex = 3; state.spotId = 'mangrove';
    refreshShadows();
    state.mode = 'catchcard';
    state.panel = 'log';
    state.lastCatch = {
      species: speciesById('mangrove-snapper'), kg: 3.84, coins: 96, perfect: true, orderBonus: 0,
    };
    state.bobber = { x: 700, y: 620 };
    state.rodBend = 0.14;
    state.wind = 1;
    spawnSparks(880, 300, '#ffd166');
    for (const p of state.particles) p.age = p.life * 0.4;
  } else if (name === 'shop') {
    state.t = 17.9;
    state.timeOfDay = 0.80;
    state.spotIndex = 1; state.spotId = 'pier';
    refreshShadows();
    state.mode = 'waiting';
    state.panel = 'shop';
    state.bobber = { x: 760, y: 610 };
    state.rodBend = 0.1;
    state.wind = 1;
  }
}

const scene = new URLSearchParams(location.hash.slice(1)).get('scene');
if (scene) stageScene(scene);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
