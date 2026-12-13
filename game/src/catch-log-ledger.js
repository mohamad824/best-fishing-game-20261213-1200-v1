// Lantern Tide — catch journal, day ledger and the day-cycle bookkeeping.
// "What the day was worth" lives here: catches, kilos, coins, best fish.

import { coinsForCatch } from './species-and-spots.js';
import { creditOrders, refreshCompletedOrders } from './shop-and-orders.js';

export function recordCatch(state, species, kg, perfect) {
  const coins = coinsForCatch(species, kg, perfect);
  const orderBonus = creditOrders(state, species.id);
  const total = coins + orderBonus;
  state.coins += total;
  state.dayCoins += total;
  state.catches += 1;
  state.totalKg += kg;
  if (kg > state.bestKg) {
    state.bestKg = kg;
    state.bestName = species.name;
  }
  const entry = state.log[species.id] || { count: 0, bestKg: 0 };
  entry.count += 1;
  entry.bestKg = Math.max(entry.bestKg, kg);
  state.log[species.id] = entry;
  state.lastCatch = { species, kg, coins: total, perfect, orderBonus };
  return state.lastCatch;
}

export function settleOrdersAfterCatch(state) {
  return refreshCompletedOrders(state);
}

// A new dawn: clock and day totals reset, gear / journal / coins persist.
export function startNewDay(state) {
  state.timeOfDay = 0.02;
  state.catches = 0;
  state.totalKg = 0;
  state.dayCoins = 0;
  state.bestKg = 0;
  state.bestName = '';
  state.mode = 'aim';
  state.panel = null;
  state.fight = null;
  state.tension = 0;
  state.tensionNorm = 0;
  state.rodBend = 0.08;
}

export function dayIsOver(state) {
  return state.timeOfDay >= 1;
}

// The clock: a full dawn→night day in about nine real minutes, slower
// while a fish is on so fights are never rushed by the sun.
export function advanceClock(state, dt) {
  const rate = state.mode === 'fight' ? 1 / 1500 : 1 / 540;
  state.timeOfDay = Math.min(1, state.timeOfDay + dt * rate);
}
