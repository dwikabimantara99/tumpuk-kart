// Chase camera that never fights the driver: high enough that the road
// ahead and the low crate stack both stay readable, looking into the
// corner, with a small shake reserved for hits and landings.

export const CHASE_CAM_SPEC = {
  distanceBehind: 8.6,
  heightAboveKart: 3.9,
  lookAheadDistance: 7.5,
  lookHeight: 1.15,
  lateralLead: 1.35,
  followLerpPerSecond: 5.4,
  headingLerpPerSecond: 3.8,
  baseFovDegrees: 62,
  shakeDecayPerSecond: 3.4,
  maxShakeOffset: 0.34,
};

export function createChaseCamState() {
  return {
    posX: 0,
    posY: CHASE_CAM_SPEC.heightAboveKart,
    posZ: -CHASE_CAM_SPEC.distanceBehind,
    lookX: 0,
    lookY: CHASE_CAM_SPEC.lookHeight,
    lookZ: CHASE_CAM_SPEC.lookAheadDistance,
    headingRad: 0,
    shake: 0,
    shakeSeed: 1,
  };
}

export function addCameraShake(state, amount) {
  state.shake = Math.min(1, state.shake + amount);
  state.shakeSeed = (state.shakeSeed * 16807) % 2147483647;
  return state;
}

function shortestAngleDelta(fromRad, toRad) {
  let delta = (toRad - fromRad) % (Math.PI * 2);
  if (delta > Math.PI) delta -= Math.PI * 2;
  if (delta < -Math.PI) delta += Math.PI * 2;
  return delta;
}

export function stepChaseCam(state, kart, dt) {
  const headingDelta = shortestAngleDelta(state.headingRad, kart.headingRad);
  const headingBlend = Math.min(1, CHASE_CAM_SPEC.headingLerpPerSecond * dt);
  state.headingRad += headingDelta * headingBlend;

  const backX = Math.sin(state.headingRad);
  const backZ = Math.cos(state.headingRad);
  const speedPull = Math.min(1.6, Math.abs(kart.speed) * 0.018);
  const targetX = kart.x - backX * (CHASE_CAM_SPEC.distanceBehind + speedPull);
  const targetZ = kart.z - backZ * (CHASE_CAM_SPEC.distanceBehind + speedPull);
  const targetY = kart.y + CHASE_CAM_SPEC.heightAboveKart
    + Math.min(0.7, Math.abs(kart.speed) * 0.008);

  const blend = Math.min(1, CHASE_CAM_SPEC.followLerpPerSecond * dt);
  state.posX += (targetX - state.posX) * blend;
  state.posY += (targetY - state.posY) * blend;
  state.posZ += (targetZ - state.posZ) * blend;

  const leadX = Math.sin(kart.headingRad) * CHASE_CAM_SPEC.lookAheadDistance
    + Math.cos(kart.headingRad) * kart.steer * CHASE_CAM_SPEC.lateralLead;
  const leadZ = Math.cos(kart.headingRad) * CHASE_CAM_SPEC.lookAheadDistance
    - Math.sin(kart.headingRad) * kart.steer * CHASE_CAM_SPEC.lateralLead;
  state.lookX = kart.x + leadX;
  state.lookY = kart.y + CHASE_CAM_SPEC.lookHeight;
  state.lookZ = kart.z + leadZ;

  if (state.shake > 0) {
    state.shake = Math.max(0,
      state.shake - CHASE_CAM_SPEC.shakeDecayPerSecond * dt * 0.35);
  }
  return state;
}

export function chaseCamShakeOffset(state, timeSeconds) {
  if (state.shake <= 0) return { x: 0, y: 0 };
  const amp = state.shake * CHASE_CAM_SPEC.maxShakeOffset;
  const phase = state.shakeSeed % 97;
  return {
    x: Math.sin(timeSeconds * 61 + phase) * amp,
    y: Math.cos(timeSeconds * 53 + phase * 1.7) * amp * 0.7,
  };
}

export function chaseCamFov(boostFovOffset) {
  return CHASE_CAM_SPEC.baseFovDegrees + boostFovOffset;
}

export function snapChaseCamBehindKart(state, kart) {
  state.headingRad = kart.headingRad;
  state.posX = kart.x - Math.sin(kart.headingRad) * CHASE_CAM_SPEC.distanceBehind;
  state.posZ = kart.z - Math.cos(kart.headingRad) * CHASE_CAM_SPEC.distanceBehind;
  state.posY = kart.y + CHASE_CAM_SPEC.heightAboveKart;
  state.shake = 0;
  return state;
}
