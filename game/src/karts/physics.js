// Arcade kart motion on a spline track: progress `s` along the centreline
// plus a lateral offset. This model can never fall off the world, so laps,
// AI and finishes always resolve; skill lives in steering, drift and the
// cargo stack, not in fighting a free-body simulation.

export const BASE_TOP_SPEED = 42; // metres per second before multipliers
export const ROAD_HALF_WIDTH = 7.5;
export const OFFROAD_LIMIT = 11.5;
export const STACK_SPEED_BONUS = 0.028; // per crate, capped below
export const STACK_SPEED_CAP = 10;

export function createKartState(racer, gridSlot) {
  return {
    racer,
    s: -gridSlot.row * 7,
    lateral: gridSlot.lateral,
    speed: 0,
    steer: 0,
    driftAngle: 0,
    drifting: false,
    boostTime: 0,
    boostPower: 0,
    spinTime: 0,
    invulnTime: 0,
    stack: 0,
    sway: 0,
    offroad: false,
    finished: false,
    finishTime: 0,
  };
}

export function stackSpeedFactor(stack) {
  return 1 + Math.min(stack, STACK_SPEED_CAP) * STACK_SPEED_BONUS;
}

export function targetTopSpeed(state, surfaceGrip) {
  const base = BASE_TOP_SPEED * state.racer.topSpeed;
  const stacked = base * stackSpeedFactor(state.stack);
  const boosted = state.boostTime > 0 ? stacked * (1 + state.boostPower) : stacked;
  return state.offroad ? Math.min(boosted, BASE_TOP_SPEED * 0.52 * surfaceGrip) : boosted;
}

// input: { throttle 0..1, brake 0..1, steer -1..1, driftHeld bool }
// env: { surfaceGrip, curvature } sampled from the track at state.s
export function stepKart(state, input, env, dt) {
  if (state.finished) {
    state.speed = Math.max(0, state.speed - 18 * dt);
    state.s += state.speed * dt;
    return state;
  }
  if (state.spinTime > 0) {
    state.spinTime = Math.max(0, state.spinTime - dt);
    state.speed = Math.max(0, state.speed - 26 * dt);
    state.s += state.speed * dt;
    state.sway *= Math.max(0, 1 - 4 * dt);
    return state;
  }
  state.invulnTime = Math.max(0, state.invulnTime - dt);
  state.boostTime = Math.max(0, state.boostTime - dt);
  state.offroad = Math.abs(state.lateral) > ROAD_HALF_WIDTH;

  const top = targetTopSpeed(state, env.surfaceGrip);
  const accelRate = 15 * state.racer.accel * (state.offroad ? 0.45 : 1);
  if (input.throttle > 0) {
    state.speed += accelRate * input.throttle * dt * (1 - state.speed / (top * 1.25));
  }
  if (input.brake > 0) state.speed -= 30 * input.brake * dt;
  const drag = state.offroad ? 7.5 : 2.2;
  if (state.speed > top) state.speed = Math.max(top, state.speed - drag * 3 * dt);
  state.speed = Math.max(0, state.speed - drag * dt * (input.throttle > 0 ? 0.25 : 1));

  const speedRatio = Math.min(1, state.speed / BASE_TOP_SPEED);
  const steerAuthority = (0.35 + 0.65 * speedRatio) * state.racer.grip;
  state.steer += (input.steer - state.steer) * Math.min(1, 9 * dt);
  state.drifting = input.driftHeld && Math.abs(state.steer) > 0.25 && state.speed > 14;
  const lateralRate = state.steer * (state.drifting ? 13.5 : 9.5) * steerAuthority;
  state.lateral += lateralRate * dt;
  // Centrifugal push: fast corners throw the kart wide unless the driver
  // counters, which is what makes the racing line worth learning.
  state.lateral += env.curvature * state.speed * state.speed * 0.0016 * dt;
  state.lateral = Math.max(-OFFROAD_LIMIT, Math.min(OFFROAD_LIMIT, state.lateral));

  const targetDrift = state.drifting ? state.steer * 0.62 : state.steer * 0.16;
  state.driftAngle += (targetDrift - state.driftAngle) * Math.min(1, 7 * dt);
  // Cargo sway follows lateral violence; the stack module reads this to
  // decide when crates topple.
  const swayTarget = -lateralRate * 0.045 * (1 + state.stack * 0.16);
  state.sway += (swayTarget - state.sway) * Math.min(1, 5 * dt);

  state.s += state.speed * dt * (state.drifting ? 0.97 : 1);
  return state;
}

export function applyBoost(state, power, seconds) {
  state.boostPower = Math.max(state.boostPower, power);
  state.boostTime = Math.max(state.boostTime, seconds);
  state.speed += BASE_TOP_SPEED * power * 0.35;
  return state;
}

// Simple pairwise shove in s/lateral space. Heavier karts push lighter
// ones; nobody tunnels because relative speeds here stay small.
export function resolveKartContacts(states) {
  for (let i = 0; i < states.length; i += 1) {
    for (let j = i + 1; j < states.length; j += 1) {
      const a = states[i];
      const b = states[j];
      const ds = b.s - a.s;
      const dl = b.lateral - a.lateral;
      if (Math.abs(ds) > 3.4 || Math.abs(dl) > 1.9) continue;
      const push = (1.9 - Math.abs(dl)) * 0.5;
      const sign = dl === 0 ? (i % 2 === 0 ? 1 : -1) : Math.sign(dl);
      const totalWeight = a.racer.weight + b.racer.weight;
      a.lateral -= sign * push * (b.racer.weight / totalWeight) * 2;
      b.lateral += sign * push * (a.racer.weight / totalWeight) * 2;
      const closing = a.speed - b.speed;
      if (Math.abs(ds) < 2.6 && closing > 2) {
        const slower = ds > 0 ? b : a;
        const faster = ds > 0 ? a : b;
        faster.speed -= closing * 0.35;
        slower.speed += closing * 0.2;
      }
    }
  }
  return states;
}
