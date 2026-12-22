// TUMPUK race simulation: spline arc-length state for 8 karts.
// s = metres along the closed spline (unwrapped), lat = metres from
// the centre line. Lap, AI, items and finish can never get lost.

import { TRACK_ATLAS, trackControlPoints } from '../tracks/atlas.js';
import { RACERS } from '../karts/roster.js';
import { rollComebackItem } from '../items/comeback.js';
import { itemById } from '../items/itemTable.js';
import { DRIFT_TIERS } from '../feel/drift.js';
import { makeRng, clamp } from '../core/prng.js';

export const RACE_LAPS = 3;
export const FIELD_SIZE = 8;
export const MAX_STACK = 6;

function polylineLength(points) {
  let total = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    total += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return total;
}

function curvatureSamples(points, count) {
  const out = new Float32Array(count);
  const n = points.length;
  for (let i = 0; i < count; i++) {
    const idx = Math.floor((i / count) * n);
    const prev = points[(idx - 2 + n) % n];
    const here = points[idx];
    const next = points[(idx + 2) % n];
    const a1 = Math.atan2(here[1] - prev[1], here[0] - prev[0]);
    const a2 = Math.atan2(next[1] - here[1], next[0] - here[0]);
    let d = a2 - a1;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    out[i] = d;
  }
  return out;
}

export function createRace(trackIndex = 0, seed = 101) {
  const track = TRACK_ATLAS[trackIndex % TRACK_ATLAS.length];
  const points = trackControlPoints(track, 120);
  const length = polylineLength(points);
  const rng = makeRng(seed);
  const karts = RACERS.slice(0, FIELD_SIZE).map((racer, i) => {
    const row = Math.floor(i / 2);
    const col = i % 2;
    return {
      racer,
      index: i,
      isPlayer: i === 2,
      s: -6 - row * 7,
      lat: col === 0 ? -3.4 : 3.4,
      speed: 0,
      steerVis: 0,
      driftCharge: 0,
      driftTier: 0,
      drifting: false,
      boostT: 0,
      boostTier: 0,
      stack: 0,
      sway: 0,
      spinT: 0,
      spinAngle: 0,
      invulnT: 0,
      shieldT: 0,
      item: null,
      lap: 1,
      lapStart: 0,
      lastLap: 0,
      bestLap: 0,
      finished: false,
      finishTime: 0,
      place: i + 1,
      aiPhase: rng.range(0, Math.PI * 2),
      aiSkill: rng.range(0.92, 1.0),
      itemCooldown: rng.range(4, 10),
      shortcutUsedLap: 0,
    };
  });
  const pickups = [];
  for (let row = 0; row < 9; row++) {
    for (const lat of [-4.6, -1.6, 1.6, 4.6]) {
      pickups.push({
        s: ((row + 0.5) / 9) * length,
        lat,
        active: true,
        respawnT: 0,
      });
    }
  }
  return {
    track,
    points,
    length,
    curvature: curvatureSamples(points, 360),
    karts,
    pickups,
    projectiles: [],
    rng,
    time: 0,
    phase: 'countdown',
    countdownT: 3.2,
    events: [],
    playerFinishPlace: 0,
  };
}

export function curvatureAt(race, s) {
  const frac = (((s % race.length) + race.length) % race.length) / race.length;
  return race.curvature[Math.floor(frac * 360) % 360];
}

export function apexLatAt(race, s) {
  return clamp(-curvatureAt(race, s + 26) * 26, -4.6, 4.6);
}

function emit(race, type, kart, data = {}) {
  race.events.push({ type, kart: kart ? kart.index : -1, ...data });
}

function toppleStack(race, kart, reason) {
  if (kart.stack > 0) emit(race, 'topple', kart, { crates: kart.stack, reason });
  kart.stack = 0;
  kart.sway = 0;
}

export function hitKart(race, kart, source) {
  if (kart.invulnT > 0 || kart.finished) return false;
  if (kart.shieldT > 0) {
    kart.shieldT = 0;
    kart.invulnT = 1.6;
    emit(race, 'shieldBlock', kart, { source });
    return true;
  }
  kart.spinT = 0.72;
  kart.spinAngle = 0;
  kart.invulnT = 2.3;
  kart.driftCharge = 0;
  kart.driftTier = 0;
  toppleStack(race, kart, source);
  emit(race, 'spin', kart, { source });
  return true;
}

function useItem(race, kart) {
  if (!kart.item || kart.spinT > 0) return;
  const item = itemById(kart.item);
  const id = kart.item;
  kart.item = null;
  emit(race, 'itemUse', kart, { item: id, label: item ? item.name : id });
  if (id === 'prism-shield') {
    kart.shieldT = 9;
  } else if (id === 'spark-cell' || id === 'twin-surge' || id === 'apex-overdrive') {
    kart.boostT = id === 'spark-cell' ? 1.1 : 2.0;
    kart.boostTier = id === 'apex-overdrive' ? 3 : 2;
    if (id === 'apex-overdrive') kart.stack = Math.min(MAX_STACK, kart.stack + 2);
  } else if (id === 'pulse-dart' || id === 'ricochet-disc') {
    race.projectiles.push({
      s: kart.s + 4, lat: kart.lat, speed: kart.speed + 26,
      owner: kart.index, kind: id, life: 4,
    });
  } else if (id === 'anchor-mine') {
    race.projectiles.push({
      s: kart.s - 5, lat: kart.lat, speed: 0,
      owner: kart.index, kind: id, life: 14, armed: 0.6,
    });
  } else if (id === 'storm-ring') {
    for (const other of race.karts) {
      if (other !== kart && Math.abs(other.s - kart.s) < 17) hitKart(race, other, 'storm-ring');
    }
  } else if (id === 'slipstream-tether') {
    kart.boostT = 2.6;
    kart.boostTier = 3;
    const ahead = race.karts
      .filter((o) => o !== kart && o.s > kart.s)
      .sort((a, b) => a.s - b.s)[0];
    if (ahead && ahead.stack > 0) {
      ahead.stack -= 1;
      kart.stack = Math.min(MAX_STACK, kart.stack + 1);
      emit(race, 'tetherSteal', kart, { from: ahead.index });
    }
  }
}

function collectPickups(race, kart) {
  const sMod = ((kart.s % race.length) + race.length) % race.length;
  for (const box of race.pickups) {
    if (!box.active) continue;
    let ds = Math.abs(box.s - sMod);
    ds = Math.min(ds, race.length - ds);
    if (ds < 2.6 && Math.abs(box.lat - kart.lat) < 2.1) {
      box.active = false;
      box.respawnT = 6;
      kart.stack = Math.min(MAX_STACK, kart.stack + 1);
      if (!kart.item) kart.item = rollComebackItem(kart.place, race.rng, FIELD_SIZE);
      emit(race, 'pickup', kart, { stack: kart.stack, item: kart.item });
      return;
    }
  }
}

function tryShortcut(race, kart) {
  if (kart.shortcutUsedLap === kart.lap) return;
  const sMod = ((kart.s % race.length) + race.length) % race.length;
  for (const cut of race.track.shortcuts || []) {
    const cutS = cut.at * race.length;
    let ds = Math.abs(cutS - sMod);
    ds = Math.min(ds, race.length - ds);
    const onSide = Math.sign(kart.lat) === cut.side && Math.abs(kart.lat) > 5.2;
    if (ds < 7 && onSide && kart.speed > 19) {
      kart.shortcutUsedLap = kart.lap;
      kart.s += 30;
      if (kart.stack >= 5 && race.rng.chance(0.45)) {
        kart.stack -= 2;
        emit(race, 'shortcutShed', kart, { name: cut.name });
      }
      emit(race, 'shortcut', kart, { name: cut.name });
      return;
    }
  }
}

function stepKart(race, kart, input, dt) {
  const halfRoad = (race.track.roadWidth || 15) / 2;
  if (kart.invulnT > 0) kart.invulnT -= dt;
  if (kart.shieldT > 0) kart.shieldT -= dt;
  if (kart.boostT > 0) kart.boostT -= dt;
  else kart.boostTier = 0;

  if (kart.spinT > 0) {
    kart.spinT -= dt;
    const done = 1 - Math.max(0, kart.spinT) / 0.72;
    kart.spinAngle = Math.PI * 2 * (1 - (1 - done) * (1 - done));
    kart.speed = Math.max(4, kart.speed - 26 * dt);
    kart.s += kart.speed * dt;
    return;
  }
  kart.spinAngle = 0;

  const stackBonus = 1 + kart.stack * 0.028;
  const boostBonus = kart.boostT > 0 ? 1.22 + kart.boostTier * 0.06 : 1;
  let top = 33 * (kart.racer.topSpeed || 1) * stackBonus * boostBonus;
  const offroad = Math.abs(kart.lat) > halfRoad;
  if (offroad && kart.boostTier < 3) top *= 0.52;

  if (input.throttle > 0) {
    kart.speed += (13 * (kart.racer.accel || 1)) * dt * (1 - kart.speed / (top * 1.25));
  } else {
    kart.speed -= 7 * dt;
  }
  if (input.brake) kart.speed -= 20 * dt;
  kart.speed = clamp(kart.speed, 0, top * 1.08);
  if (kart.speed > top) kart.speed = Math.max(top, kart.speed - 9 * dt);

  const curve = curvatureAt(race, kart.s + 14);
  const wantsDrift = input.driftHeld && Math.abs(input.steer) > 0.25 && kart.speed > 15;
  if (wantsDrift) {
    kart.drifting = true;
    kart.driftCharge += dt * (kart.racer.driftCharge || 1);
    kart.driftTier = kart.driftCharge >= 2.8 ? 3
      : kart.driftCharge >= 1.6 ? 2
        : kart.driftCharge >= 0.7 ? 1 : 0;
  } else {
    if (kart.drifting && kart.driftTier > 0) {
      kart.boostT = 0.7 + kart.driftTier * 0.45;
      kart.boostTier = kart.driftTier;
      emit(race, 'driftBoost', kart, { tier: kart.driftTier });
    }
    kart.drifting = false;
    kart.driftCharge = 0;
    kart.driftTier = 0;
  }

  const grip = kart.racer.grip || 1;
  const latRate = input.steer * (kart.drifting ? 10.5 : 8.2) * grip;
  kart.lat += latRate * dt;
  kart.lat -= curve * kart.speed * dt * 1.35;
  kart.lat = clamp(kart.lat, -halfRoad - 3.4, halfRoad + 3.4);
  kart.steerVis = input.steer;

  const lateralAccel = Math.abs(latRate) + Math.abs(curve) * kart.speed * 0.55;
  const apex = apexLatAt(race, kart.s);
  const onApex = Math.abs(kart.lat - apex) < 2.4;
  const swayTarget = clamp(
    (input.steer * 0.5 + curve * kart.speed * 0.06) * (0.35 + kart.stack * 0.14)
      * (onApex ? 0.35 : 1),
    -1, 1,
  );
  kart.sway += (swayTarget - kart.sway) * Math.min(1, dt * 5);
  if (kart.stack >= 4 && lateralAccel > 13.5 && !onApex && race.rng.chance(dt * 0.9)) {
    toppleStack(race, kart, 'hard-corner');
    kart.speed *= 0.82;
    emit(race, 'cornerTopple', kart, {});
  }

  kart.s += kart.speed * dt;
  collectPickups(race, kart);
  tryShortcut(race, kart);
  if (input.itemPressed) useItem(race, kart);

  const lapNow = Math.floor(Math.max(0, kart.s) / race.length) + 1;
  if (lapNow > kart.lap && kart.s > 0) {
    kart.lastLap = race.time - kart.lapStart;
    if (!kart.bestLap || kart.lastLap < kart.bestLap) kart.bestLap = kart.lastLap;
    kart.lapStart = race.time;
    kart.lap = lapNow;
    emit(race, 'lap', kart, { lap: lapNow, lastLap: kart.lastLap });
  }
  if (!kart.finished && kart.s >= RACE_LAPS * race.length) {
    kart.finished = true;
    kart.finishTime = race.time;
    emit(race, 'finish', kart, {});
  }
}

function aiInput(race, kart, dt) {
  const player = race.karts.find((k) => k.isPlayer);
  const gap = player ? kart.s - player.s : 0;
  const rubber = clamp(1 - gap * 0.00045, 0.94, 1.06);
  const targetLat = apexLatAt(race, kart.s)
    + Math.sin(race.time * 0.7 + kart.aiPhase) * 1.6;
  const steer = clamp((targetLat - kart.lat) * 0.32, -1, 1);
  const curve = Math.abs(curvatureAt(race, kart.s + 30));
  const braking = curve > 0.32 && kart.speed > 27;
  kart.itemCooldown -= dt;
  let itemPressed = false;
  if (kart.item && kart.itemCooldown <= 0) {
    itemPressed = true;
    kart.itemCooldown = race.rng.range(5, 11);
  }
  return {
    steer,
    throttle: braking ? 0.35 : rubber,
    brake: braking,
    driftHeld: curve > 0.16 && kart.speed > 20,
    itemPressed,
  };
}

function stepProjectiles(race, dt) {
  const alive = [];
  for (const p of race.projectiles) {
    p.life -= dt;
    if (p.armed > 0) p.armed -= dt;
    p.s += p.speed * dt;
    let dead = p.life <= 0;
    if (!dead && (!p.armed || p.armed <= 0)) {
      for (const kart of race.karts) {
        if (kart.index === p.owner) continue;
        if (Math.abs(kart.s - p.s) < 2.8 && Math.abs(kart.lat - p.lat) < 2.2) {
          if (hitKart(race, kart, p.kind)) dead = true;
          break;
        }
      }
    }
    if (!dead) alive.push(p);
  }
  race.projectiles = alive;
}

export function updatePlaces(race) {
  const sorted = race.karts.slice().sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.s - a.s;
  });
  sorted.forEach((kart, i) => { kart.place = i + 1; });
  return sorted;
}

export function stepRace(race, playerInput, dt) {
  race.events.length = 0;
  if (race.phase === 'countdown') {
    race.countdownT -= dt;
    if (race.countdownT <= 0) {
      race.phase = 'racing';
      race.time = 0;
      for (const kart of race.karts) kart.lapStart = 0;
      emit(race, 'go', null, {});
    }
    return race;
  }
  if (race.phase === 'finished') return race;
  race.time += dt;
  for (const box of race.pickups) {
    if (!box.active) {
      box.respawnT -= dt;
      if (box.respawnT <= 0) box.active = true;
    }
  }
  for (const kart of race.karts) {
    if (kart.finished) {
      kart.speed = Math.max(10, kart.speed - 6 * dt);
      kart.s += kart.speed * dt;
      continue;
    }
    const input = kart.isPlayer ? playerInput : aiInput(race, kart, dt);
    stepKart(race, kart, input, dt);
  }
  stepProjectiles(race, dt);
  const sorted = updatePlaces(race);
  const player = race.karts.find((k) => k.isPlayer);
  if (player && player.finished && race.phase === 'racing') {
    race.phase = 'finished';
    race.playerFinishPlace = player.place;
    for (const kart of sorted) {
      if (!kart.finished) {
        kart.finishTime = race.time + Math.max(0.09, (RACE_LAPS * race.length - kart.s) / 30);
        kart.finished = true;
      }
    }
    updatePlaces(race);
  }
  return race;
}

export function stageShot(race, name) {
  race.phase = 'racing';
  const L = race.length;
  const player = race.karts.find((k) => k.isPlayer);
  const others = race.karts.filter((k) => !k.isPlayer);
  const place = (kart, s, lat, speed, stack) => {
    kart.s = s;
    kart.lat = lat;
    kart.speed = speed;
    kart.stack = stack;
    kart.finished = false;
    kart.spinT = 0;
    kart.lap = Math.floor(Math.max(0, s) / L) + 1;
  };
  if (name === 'grid-start') {
    race.phase = 'countdown';
    race.countdownT = 1.4;
    race.time = 0;
    race.karts.forEach((kart, i) => {
      const row = Math.floor(i / 2);
      place(kart, -6 - row * 7, i % 2 === 0 ? -3.4 : 3.4, 0, 0);
    });
  } else if (name === 'item-spin-shortcut') {
    race.time = 96.4;
    const base = L * 1.62;
    place(player, base, 3.8, 29, 4);
    player.item = 'storm-ring';
    player.boostT = 1.2;
    player.boostTier = 2;
    others.forEach((kart, i) => {
      const ahead = i === 0 ? 17 : i === 1 ? 8 : -16 - (i - 2) * 8;
      place(kart, base + ahead, -4.4 + (i % 4) * 2.7, 27, i % 4);
    });
    const victim = others[1];
    victim.spinT = 0.4;
    victim.spinAngle = 2.4;
    victim.stack = 0;
    race.projectiles.push({
      s: base + 13, lat: 1.2, speed: 40, owner: player.index, kind: 'pulse-dart', life: 3,
    });
  } else if (name === 'finish-cup') {
    race.time = 142.38;
    const base = L * 3 - 14;
    place(player, base, -0.8, 31, 5);
    player.boostT = 1.4;
    player.boostTier = 3;
    others.forEach((kart, i) => {
      place(kart, base - 3 - i * 8, -4.6 + (i % 4) * 3.1, 29, 2 + (i % 4));
    });
  } else {
    race.time = 48.21;
    const base = L * 1.34;
    place(player, base, 1.4, 30, 5);
    player.drifting = true;
    player.driftTier = 2;
    player.driftCharge = 1.7;
    player.boostT = 1.1;
    player.boostTier = 2;
    player.steerVis = -0.8;
    player.sway = 0.62;
    player.item = 'apex-overdrive';
    others.forEach((kart, i) => {
      const ahead = i === 0 ? 19 : i === 1 ? 10.5 : -15 - (i - 2) * 8;
      place(kart, base + ahead, -4.4 + (i % 4) * 2.9, 28, 1 + (i % 5));
      kart.sway = (i % 3 - 1) * 0.4;
    });
  }
  updatePlaces(race);
  return race;
}

export { DRIFT_TIERS };
