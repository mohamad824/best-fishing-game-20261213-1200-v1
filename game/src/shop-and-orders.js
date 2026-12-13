// Lantern Tide — harbour shop purchases and order-board bookkeeping.

import { GEAR_TRACKS, BAITS, makeHarbourOrders } from './species-and-spots.js';
import { LINE_HEADROOM } from './reel-fight-tension.js';

// Returns a toast string, or null if the purchase did not happen.
export function buyGearTier(state, trackId) {
  const track = GEAR_TRACKS.find((g) => g.id === trackId);
  if (!track) return null;
  const tier = state.gear[trackId];
  const next = track.tiers[tier + 1];
  if (!next) return `${track.name} is already max tier ★`;
  if (state.coins < next.price) return `Need 🪙${next.price} for ${next.name} — catch more fish!`;
  state.coins -= next.price;
  state.gear[trackId] = tier + 1;
  if (trackId === 'line') state.tensionMax = LINE_HEADROOM[state.gear.line];
  return `${track.icon} ${next.name} equipped — ${next.note}`;
}

export function chooseBait(state, baitId) {
  const bait = BAITS.find((b) => b.id === baitId);
  if (!bait) return null;
  if (state.baitId === baitId) return `${bait.name} already on the hook`;
  if (bait.price > 0) {
    if (state.coins < bait.price) return `Need 🪙${bait.price} for ${bait.name}`;
    state.coins -= bait.price;
  }
  state.baitId = baitId;
  return `🪱 ${bait.name} on the hook — ${bait.note}`;
}

// Credit a landed fish against the order board. Returns bonus coins paid.
export function creditOrders(state, speciesId) {
  let bonus = 0;
  for (const order of state.orders) {
    if (order.speciesId === speciesId && order.have < order.need) {
      order.have += 1;
      if (order.have >= order.need) bonus += order.bonus;
    }
  }
  return bonus;
}

export function refreshCompletedOrders(state) {
  const done = state.orders.filter((o) => o.have >= o.need);
  if (!done.length) return false;
  const kept = state.orders.filter((o) => o.have < o.need);
  const fresh = makeHarbourOrders(state.rand, kept.map((o) => o.speciesId));
  state.orders = kept.concat(fresh).slice(0, 3);
  return true;
}
