// Lantern Tide — the fight. Hold to reel, release to ease. The fish
// telegraphs its surges; reading them beats mashing, and the line snaps
// if you hold through one. Tension is the whole game, so it is tuned loud.

export const REEL_SPEED = [1.0, 1.3, 1.65, 2.1];
export const LINE_HEADROOM = [100, 125, 155, 195];

export function startFight(state, species, kg, perfect) {
  const startDist = 13 + Math.min(15, kg * 1.1) + state.rand() * 4;
  state.fight = {
    species, kg, perfect,
    dist: startDist, startDist,
    stamina: 1,
    x: state.bobber.x, y: state.bobber.y + 26,
    dir: 1, swimPhase: state.rand() * Math.PI * 2,
    surgeAt: state.t + 1.6 + state.rand() * 1.8,
    surgeWarn: false, surging: false, surgeEnds: 0, surgeDir: 1,
    leapT: -1, leapAt: state.t + 1.2 + state.rand() * 2,
    overTensionFor: 0,
    angle: 0,
  };
  state.tension = 26;
  state.tensionMax = LINE_HEADROOM[state.gear.line];
  state.mode = 'fight';
}

// events: onLeap(x,y), onSplash(x,y,big), onSnap(), onLanded(), onSurgeWarn()
export function updateFight(state, dt, reeling, events) {
  const f = state.fight;
  if (!f) return;
  const strength = f.species.fight * (0.75 + f.kg / f.species.maxKg * 0.55);

  // Surge cycle: warn (arrow + splash) → surge → recover.
  if (!f.surging && !f.surgeWarn && state.t >= f.surgeAt - 0.65) {
    f.surgeWarn = true;
    f.surgeDir = state.rand() < 0.5 ? -1 : 1;
    events.onSurgeWarn(f.x, f.y, f.surgeDir);
  }
  if (!f.surging && state.t >= f.surgeAt) {
    f.surging = true;
    f.surgeWarn = false;
    f.surgeEnds = state.t + 1.05 + state.rand() * 0.5;
    events.onSplash(f.x, Math.min(f.y, 640), true);
  }
  if (f.surging && state.t >= f.surgeEnds) {
    f.surging = false;
    f.surgeAt = state.t + (2.0 + state.rand() * 2.2) * (0.6 + f.stamina * 0.7);
  }

  // Tension dynamics.
  if (reeling) {
    const load = 29 * strength * (f.surging ? 2.35 : 1) * (0.5 + f.stamina * 0.6);
    state.tension += load * dt;
    f.dist -= REEL_SPEED[state.gear.reel] * dt * (f.surging ? 0.3 : 2.35);
    // Stamina drains fastest in the green/amber sweet band.
    const frac = state.tension / state.tensionMax;
    const band = frac < 0.18 ? 0.4 : frac < 0.78 ? 1 : 0.55;
    f.stamina -= dt * 0.078 * band / strength;
  } else {
    state.tension -= 62 * dt;
    if (f.surging) f.dist += dt * 1.7 * strength;
    else f.dist += dt * 0.18;
    f.stamina = Math.min(1, f.stamina + dt * 0.012);
  }
  state.tension = Math.max(0, state.tension);
  f.dist = Math.max(0, Math.min(f.startDist + 6, f.dist));

  // Snap check: a grace beat at the red line, then it goes.
  if (state.tension >= state.tensionMax) {
    f.overTensionFor += dt;
    if (f.overTensionFor > 0.32) {
      events.onSnap();
      return;
    }
  } else {
    f.overTensionFor = Math.max(0, f.overTensionFor - dt * 2);
  }

  // Fish position: distance maps to screen, it runs side to side and
  // leaps clear of the water when fresh or panicking.
  f.swimPhase += dt * (2 + strength);
  const baseX = 400 + (f.dist / (f.startDist + 6)) * 720;
  const runX = Math.sin(f.swimPhase * 0.7) * 90 * f.stamina
    + (f.surging ? f.surgeDir * 70 : 0);
  f.x += ((baseX + runX) - f.x) * Math.min(1, dt * 2.4);
  const waterY = 545 + (f.dist / (f.startDist + 6)) * 120;

  if (f.leapT < 0 && state.t >= f.leapAt && f.stamina > 0.18) {
    f.leapT = 0;
    events.onLeap(f.x, waterY);
  }
  if (f.leapT >= 0) {
    f.leapT += dt * 1.45;
    const lt = Math.min(1, f.leapT);
    f.y = waterY - Math.sin(lt * Math.PI) * (150 + f.kg * 4);
    f.angle = (lt - 0.5) * 1.5 * (f.dir >= 0 ? 1 : -1);
    if (f.leapT >= 1) {
      f.leapT = -1;
      f.leapAt = state.t + 2.2 + state.rand() * 3.2;
      events.onSplash(f.x, waterY, true);
    }
  } else {
    f.y += ((waterY + Math.sin(f.swimPhase * 1.7) * 16) - f.y) * Math.min(1, dt * 3);
    f.angle = Math.sin(f.swimPhase * 1.7) * 0.16;
  }
  f.dir = Math.cos(f.swimPhase * 0.7) >= 0 ? 1 : -1;

  state.rodBend = Math.min(1, 0.25 + (state.tension / state.tensionMax) * 0.85);
  state.tensionNorm = Math.min(1, state.tension / state.tensionMax);

  if (f.dist <= 1.4 || (f.stamina <= 0 && f.dist <= 6.5)) {
    events.onLanded();
  }
}

export function fishScreenLength(fight) {
  return 112 + Math.min(196, fight.kg * 11.5);
}
