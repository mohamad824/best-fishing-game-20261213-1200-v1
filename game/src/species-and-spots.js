// Lantern Tide — species, spots, gear and harbour orders.
// Pure data plus the small pure helpers that read it. No drawing here.

export const SPOTS = [
  {
    id: 'shallows', key: '1', name: 'Reed Shallows', depth: '1.2 m', current: 'still',
    blurb: 'Warm skinny water. Small fish, fast bites, dawn is magic here.',
    castMin: 0.30, castMax: 0.72, biteSpeed: 1.35, snag: 0.02,
    skyTint: '#ffb37a', signX: 70,
  },
  {
    id: 'pier', key: '2', name: 'Old Pier', depth: '3.5 m', current: 'gentle',
    blurb: 'Barnacled posts and shade. Bream gather under the planks at noon.',
    castMin: 0.38, castMax: 0.88, biteSpeed: 1.0, snag: 0.05,
    skyTint: '#ffd9a0', signX: 300,
  },
  {
    id: 'channel', key: '3', name: 'Deep Channel', depth: '9 m', current: 'strong',
    blurb: 'The river’s dark throat. Long casts, heavy fish, snapped lines.',
    castMin: 0.55, castMax: 1.0, biteSpeed: 0.72, snag: 0.08,
    skyTint: '#7fd4c9', signX: 560,
  },
  {
    id: 'mangrove', key: '4', name: 'Mangrove Roots', depth: '2.4 m', current: 'tidal',
    blurb: 'A maze of roots that wakes at dusk. Snappers and moon eels.',
    castMin: 0.34, castMax: 0.80, biteSpeed: 0.9, snag: 0.12,
    skyTint: '#b7e6a2', signX: 830,
  },
];

// timeBias: 0 dawn, 0.35 midday, 0.68 dusk, 1 night. rarity 1..5 (stars).
export const SPECIES = [
  { id: 'ember-minnow', name: 'Ember Minnow', spot: 'shallows', timeBias: 0.05, minKg: 0.08, maxKg: 0.4,
    value: 6, rarity: 1, fight: 0.25, body: '#f2a65a', belly: '#ffe3b3', fin: '#d96f32', pattern: 'plain', shape: 'slim' },
  { id: 'reed-perch', name: 'Reed Perch', spot: 'shallows', timeBias: 0.2, minKg: 0.3, maxKg: 1.4,
    value: 14, rarity: 1, fight: 0.45, body: '#7fb069', belly: '#e9f5c8', fin: '#4c7a3f', pattern: 'bars', shape: 'deep' },
  { id: 'silver-dace', name: 'Silver Dace', spot: 'shallows', timeBias: 0.4, minKg: 0.2, maxKg: 0.9,
    value: 11, rarity: 1, fight: 0.4, body: '#cfd8dc', belly: '#ffffff', fin: '#90a4ae', pattern: 'stripe', shape: 'slim' },
  { id: 'glass-shrimp-eater', name: 'Lantern Koi', spot: 'shallows', timeBias: 0.72, minKg: 0.8, maxKg: 3.2,
    value: 48, rarity: 3, fight: 0.7, body: '#f6f1e7', belly: '#fffaf0', fin: '#e4572e', pattern: 'patches', shape: 'round' },
  { id: 'pier-bream', name: 'Pier Bream', spot: 'pier', timeBias: 0.38, minKg: 0.6, maxKg: 2.8,
    value: 22, rarity: 2, fight: 0.6, body: '#8d9db6', belly: '#e8edf5', fin: '#5b6b8c', pattern: 'scales', shape: 'deep' },
  { id: 'harbour-mullet', name: 'Harbour Mullet', spot: 'pier', timeBias: 0.55, minKg: 0.5, maxKg: 2.2,
    value: 18, rarity: 2, fight: 0.85, body: '#a8b8a5', belly: '#f2f5e9', fin: '#6d8268', pattern: 'stripe', shape: 'torpedo' },
  { id: 'channel-catfish', name: 'Channel Catfish', spot: 'channel', timeBias: 0.85, minKg: 2.0, maxKg: 9.5,
    value: 55, rarity: 3, fight: 1.15, body: '#4a5d7e', belly: '#c9d4e8', fin: '#2e3d5c', pattern: 'spots', shape: 'catfish' },
  { id: 'tide-pike', name: 'Tide Pike', spot: 'channel', timeBias: 0.62, minKg: 1.5, maxKg: 7.0,
    value: 62, rarity: 3, fight: 1.3, body: '#3e7c59', belly: '#e6f2d8', fin: '#27573c', pattern: 'diamonds', shape: 'pike' },
  { id: 'storm-trout', name: 'Storm Trout', spot: 'channel', timeBias: 0.3, minKg: 0.9, maxKg: 4.4,
    value: 44, rarity: 3, fight: 1.05, body: '#7a6fa0', belly: '#efe9ff', fin: '#e4572e', pattern: 'spots', shape: 'torpedo' },
  { id: 'mangrove-snapper', name: 'Mangrove Snapper', spot: 'mangrove', timeBias: 0.66, minKg: 0.8, maxKg: 4.8,
    value: 52, rarity: 3, fight: 1.0, body: '#c75146', belly: '#ffd9c9', fin: '#8c2f39', pattern: 'bands', shape: 'deep' },
  { id: 'moon-eel', name: 'Moon Eel', spot: 'mangrove', timeBias: 0.95, minKg: 0.7, maxKg: 3.6,
    value: 70, rarity: 4, fight: 0.95, body: '#2b3a67', belly: '#a9c6ff', fin: '#7fd4ff', pattern: 'glowdots', shape: 'eel' },
  { id: 'gilded-sturgeon', name: 'Gilded Sturgeon', spot: 'channel', timeBias: 0.8, minKg: 8.0, maxKg: 24.0,
    value: 320, rarity: 5, fight: 1.9, body: '#c9a227', belly: '#fff3c4', fin: '#8a6d1f', pattern: 'armour', shape: 'sturgeon' },
];

export const GEAR_TRACKS = [
  { id: 'rod', name: 'Rod', icon: '🎣', tiers: [
    { name: 'Bamboo Cane', price: 0, note: 'Cast reach ×1.0' },
    { name: 'Split-Cane Rod', price: 60, note: 'Cast reach ×1.18' },
    { name: 'Carbon Estuary Rod', price: 160, note: 'Cast reach ×1.38' },
    { name: 'Lanternmaster Rod', price: 380, note: 'Cast reach ×1.6, softer tip' },
  ] },
  { id: 'reel', name: 'Reel', icon: '🌀', tiers: [
    { name: 'Wooden Spool', price: 0, note: 'Reel speed ×1.0' },
    { name: 'Brass Reel', price: 55, note: 'Reel speed ×1.3' },
    { name: 'Sealed Drag Reel', price: 150, note: 'Reel speed ×1.65' },
    { name: 'Tidewinch Pro', price: 340, note: 'Reel speed ×2.1' },
  ] },
  { id: 'line', name: 'Line', icon: '🧵', tiers: [
    { name: 'Cotton Twine', price: 0, note: 'Tension headroom 100' },
    { name: 'Braided Silk', price: 50, note: 'Tension headroom 125' },
    { name: 'Fluorocarbon', price: 140, note: 'Tension headroom 155' },
    { name: 'Moonwire', price: 320, note: 'Tension headroom 195' },
  ] },
  { id: 'lure', name: 'Lure', icon: '✨', tiers: [
    { name: 'Bread Crust', price: 0, note: 'Bite rate ×1.0' },
    { name: 'Glow Bead', price: 45, note: 'Bite rate ×1.35' },
    { name: 'Firefly Spoon', price: 130, note: 'Bite rate ×1.8' },
    { name: 'Lantern Charm', price: 300, note: 'Bite rate ×2.4, rarer fish' },
  ] },
];

export const BAITS = [
  { id: 'crumb', name: 'Crumb', price: 0, note: 'Shallows favourite', spotBoost: 'shallows' },
  { id: 'worm', name: 'Mud Worm', price: 8, note: 'Catfish & bream', spotBoost: 'pier' },
  { id: 'shrimp', name: 'Glass Shrimp', price: 14, note: 'Snapper & eel', spotBoost: 'mangrove' },
  { id: 'minnow', name: 'Live Minnow', price: 20, note: 'Pike & sturgeon', spotBoost: 'channel' },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

export function spotById(id) {
  return SPOTS.find((s) => s.id === id) || SPOTS[0];
}

// How likely a species is to bite at this spot / time / bait / lure tier.
export function biteWeight(species, spotId, timeOfDay, baitId, lureTier) {
  let w = species.spot === spotId ? 10 : 0.7;
  const timeGap = Math.abs(species.timeBias - timeOfDay);
  w *= Math.max(0.12, 1.25 - timeGap * 1.9);
  const bait = BAITS.find((b) => b.id === baitId);
  if (bait && bait.spotBoost === species.spot) w *= 1.5;
  if (species.rarity >= 4) w *= 0.10 + lureTier * 0.07;
  if (species.rarity === 5) w *= 0.35;
  return w;
}

export function pickSpecies(spotId, timeOfDay, baitId, lureTier, rand) {
  const weights = SPECIES.map((s) => biteWeight(s, spotId, timeOfDay, baitId, lureTier));
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = rand() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[SPECIES.length - 1];
}

export function rollWeightKg(species, rand) {
  // Skewed toward small fish; the monsters are earned.
  const t = Math.pow(rand(), 1.7);
  return species.minKg + (species.maxKg - species.minKg) * t;
}

export function coinsForCatch(species, kg, perfectHook) {
  const sizeBonus = 0.6 + (kg / species.maxKg) * 1.1;
  const base = species.value * sizeBonus;
  return Math.max(2, Math.round(perfectHook ? base * 1.5 : base));
}

export function makeHarbourOrders(rand, takenIds) {
  const pool = SPECIES.filter((s) => s.rarity <= 3 && !takenIds.includes(s.id));
  const orders = [];
  while (orders.length < 3 && pool.length) {
    const i = Math.floor(rand() * pool.length);
    const species = pool.splice(i, 1)[0];
    const count = 2 + Math.floor(rand() * 3);
    orders.push({
      speciesId: species.id, need: count, have: 0,
      bonus: Math.round(species.value * count * 0.9),
      from: ['Ferryman Jo', 'Mama Sari', 'Old Bimo', 'The Lantern Keeper'][Math.floor(rand() * 4)],
    });
  }
  return orders;
}

export function clockLabel(timeOfDay) {
  // Day runs 05:30 (dawn) to 23:30 (deep night).
  const minutes = 330 + timeOfDay * 1080;
  const h = Math.floor(minutes / 60) % 24;
  const m = Math.floor(minutes % 60);
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}

export function phaseLabel(timeOfDay) {
  if (timeOfDay < 0.14) return 'Dawn';
  if (timeOfDay < 0.42) return 'Morning';
  if (timeOfDay < 0.58) return 'Midday';
  if (timeOfDay < 0.76) return 'Dusk';
  return 'Night';
}

export function tideLabel(timeOfDay) {
  const phase = (timeOfDay * 2) % 1;
  if (phase < 0.22) return 'Tide rising ↑';
  if (phase < 0.4) return 'High tide ●';
  if (phase < 0.72) return 'Tide falling ↓';
  return 'Low tide ○';
}
