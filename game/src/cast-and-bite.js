// Lantern Tide — casting and the bite. Power, wind, the sweet-spot band,
// nibbles that tease, then the dip and the strike window.

import { SPOTS, pickSpecies, rollWeightKg } from './species-and-spots.js';

export const ROD_REACH = [1.0, 1.18, 1.38, 1.6];
export const LURE_BITE = [1.0, 1.35, 1.8, 2.4];

// Where a cast of this power lands, wind and aim included.
export function computeCastTarget(state) {
  const reach = ROD_REACH[state.gear.rod];
  const dist = state.power * reach;
  const x = 470 + dist * 620 + state.wind * 26;
  const y = 520 + dist * 150 + state.aim * 46;
  return {
    x: Math.max(430, Math.min(1215, x)),
    y: Math.max(492, Math.min(712, y)),
  };
}

// 1 inside the spot's sweet-spot band, falling off outside it. Sweet casts
// bite faster and meet better fish.
export function castQuality(state) {
  const spot = SPOTS[state.spotIndex];
  if (state.power >= spot.castMin && state.power <= spot.castMax) return 1;
  const gap = state.power < spot.castMin
    ? spot.castMin - state.power
    : state.power - spot.castMax;
  return Math.max(0.25, 1 - gap * 2.2);
}

export function beginCharge(state) {
  state.mode = 'charging';
  state.power = 0;
  state.chargeDir = 1;
}

export function updateCharge(state, dt) {
  state.power += state.chargeDir * dt * 0.85;
  if (state.power >= 1) { state.power = 1; state.chargeDir = -1; }
  if (state.power <= 0 && state.chargeDir < 0) { state.power = 0; state.chargeDir = 1; }
  state.castTarget = computeCastTarget(state);
  state.rodBend = 0.12 + state.power * 0.3;
}

export function releaseCast(state, events) {
  state.castTarget = computeCastTarget(state);
  state.castQuality = castQuality(state);
  state.mode = 'castfly';
  state.flyT = 0;
  state.flyFrom = { x: 452, y: 268 };
  state.rodBend = 0.55;
  events.onCast();
}

export function updateCastFly(state, dt, events) {
  state.flyT += dt * 1.5;
  state.rodBend = Math.max(0.08, state.rodBend - dt * 1.4);
  const t = Math.min(1, state.flyT);
  const from = state.flyFrom;
  const to = state.castTarget;
  state.bobber.x = from.x + (to.x - from.x) * t;
  state.bobber.y = from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * (150 + state.power * 110);
  if (state.flyT >= 1) {
    state.bobber.x = to.x;
    state.bobber.y = to.y;
    scheduleBite(state);
    state.mode = 'waiting';
    events.onSplash(to.x, to.y, false);
    events.onPlip();
  }
}

export function scheduleBite(state) {
  const spot = SPOTS[state.spotIndex];
  const lure = LURE_BITE[state.gear.lure];
  const base = 3.4 / (spot.biteSpeed * lure * (0.55 + state.castQuality * 0.7));
  state.biteAt = state.t + base * (0.55 + state.rand() * 0.9);
  state.nextNibble = state.t + 0.8 + state.rand() * 1.4;
  state.bobberDip = 0;
}

export function updateWaiting(state, dt, events) {
  state.rodBend = 0.08 + Math.sin(state.t * 1.6) * 0.02;
  state.bobberDip = Math.max(0, state.bobberDip - dt * 3);
  if (state.t >= state.nextNibble && state.t < state.biteAt - 0.5) {
    state.bobberDip = 0.45;
    state.nextNibble = state.t + 0.9 + state.rand() * 1.6;
    events.onNibble(state.bobber.x, state.bobber.y);
  }
  if (state.t >= state.biteAt) {
    state.mode = 'bite';
    state.biteStart = state.t;
    state.biteWindow = 0.95;
    state.bobberDip = 1;
    events.onBite(state.bobber.x, state.bobber.y);
  }
}

// Returns 'perfect' | 'hooked' | 'early' | 'late' | null (not biting).
export function strike(state) {
  if (state.mode === 'waiting') return 'early';
  if (state.mode !== 'bite') return null;
  const elapsed = state.t - state.biteStart;
  const centre = state.biteWindow * 0.45;
  if (Math.abs(elapsed - centre) < 0.16) return 'perfect';
  if (elapsed <= state.biteWindow) return 'hooked';
  return 'late';
}

export function updateBiteWindow(state, events) {
  state.bobberDip = 1;
  state.rodBend = 0.22 + Math.sin(state.t * 18) * 0.04;
  if (state.t - state.biteStart > state.biteWindow + 0.25) {
    state.mode = 'aim';
    state.bobberDip = 0;
    events.onMissed('Too slow — it spat the hook…');
  }
}

// The fish that took the bait, weighted by spot, clock, bait and lure.
export function rollHookedFish(state) {
  const spot = SPOTS[state.spotIndex];
  const species = pickSpecies(spot.id, state.timeOfDay, state.baitId, state.gear.lure, state.rand);
  let kg = rollWeightKg(species, state.rand);
  if (state.castQuality >= 1) kg *= 1.12;
  return { species, kg: Math.min(species.maxKg * 1.05, kg) };
}

export function rollWind(rand) {
  return Math.round((rand() * 2 - 1) * 3);
}
