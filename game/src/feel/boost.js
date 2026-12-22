// Boost that reads: every boost source widens the camera FOV, stretches
// twin exhaust flames and lights the speed readout, so a still frame
// already says the kart is surging.

export const BOOST_SPEC = {
  driftTierBoostSeconds: [0, 0.65, 1.05, 1.55],
  padBoostSeconds: 0.9,
  itemBoostSeconds: 1.25,
  fovKickDegrees: 10,
  fovRecoverPerSecond: 26,
  flameLengthBase: 0.55,
  flameLengthPerPower: 1.9,
  accelPerSecond: 21,
  topSpeedBonusFraction: 0.42,
};

export function createBoostState() {
  return {
    timer: 0,
    power: 0,
    source: 'none',
    fovOffset: 0,
    flameLength: 0,
    totalBoosts: 0,
  };
}

export function applyBoostImpulse(state, power, seconds, source) {
  const stronger = power > state.power || state.timer <= 0;
  if (stronger) {
    state.power = power;
    state.source = source;
  }
  state.timer = Math.max(state.timer, seconds);
  state.totalBoosts += 1;
  return state;
}

export function applyDriftTierBoost(state, tier) {
  if (tier <= 0) return state;
  const powers = [0, 0.18, 0.28, 0.38];
  return applyBoostImpulse(
    state, powers[tier], BOOST_SPEC.driftTierBoostSeconds[tier], 'drift');
}

export function applyBoostPad(state) {
  return applyBoostImpulse(state, 0.3, BOOST_SPEC.padBoostSeconds, 'pad');
}

export function applyItemBoost(state, triple) {
  return applyBoostImpulse(
    state, triple ? 0.4 : 0.32, BOOST_SPEC.itemBoostSeconds, 'item');
}

export function stepBoost(state, dt) {
  if (state.timer > 0) {
    state.timer = Math.max(0, state.timer - dt);
    if (state.timer === 0) {
      state.power = 0;
      state.source = 'none';
    }
  }
  const targetFov = state.timer > 0
    ? BOOST_SPEC.fovKickDegrees * Math.min(1, state.power / 0.38)
    : 0;
  const fovStep = BOOST_SPEC.fovRecoverPerSecond * dt;
  if (state.fovOffset < targetFov) {
    state.fovOffset = Math.min(targetFov, state.fovOffset + fovStep * 2.2);
  } else {
    state.fovOffset = Math.max(targetFov, state.fovOffset - fovStep);
  }
  state.flameLength = state.timer > 0
    ? BOOST_SPEC.flameLengthBase + state.power * BOOST_SPEC.flameLengthPerPower
    : 0;
  return state;
}

export function boostTopSpeedMultiplier(state) {
  if (state.timer <= 0) return 1;
  return 1 + BOOST_SPEC.topSpeedBonusFraction * Math.min(1, state.power / 0.38);
}

export function boostAcceleration(state, dt) {
  if (state.timer <= 0) return 0;
  return BOOST_SPEC.accelPerSecond * state.power * dt;
}

export function boostReadoutLevel(state) {
  if (state.timer <= 0) return 0;
  if (state.power >= 0.36) return 3;
  if (state.power >= 0.26) return 2;
  return 1;
}
