// Intentional drift: hold drift while steering at speed to charge a
// three-tier mini-turbo. Tier colours read at thumbnail size:
// cyan, then amber, then magenta at full charge.

export const DRIFT_TIERS = [
  { tier: 1, name: 'cyan', chargeSeconds: 0.7, boostPower: 0.18, sparkColor: 0x35e0ff },
  { tier: 2, name: 'amber', chargeSeconds: 1.6, boostPower: 0.28, sparkColor: 0xffb02e },
  { tier: 3, name: 'magenta', chargeSeconds: 2.8, boostPower: 0.38, sparkColor: 0xff3fd4 },
];

export const DRIFT_RULES = {
  minSpeedFraction: 0.45,
  hopSeconds: 0.08,
  slipAngleMaxRad: 0.62,
  counterSteerWiden: 1.35,
  inwardSteerTighten: 0.72,
  chargeDecayPerSecond: 2.4,
  releaseGraceSeconds: 0.12,
};

export function createDriftState() {
  return {
    active: false,
    direction: 0,
    charge: 0,
    tier: 0,
    hopTimer: 0,
    slipAngle: 0,
    releasedTier: 0,
    releaseTimer: 0,
  };
}

export function driftTierForCharge(chargeSeconds) {
  let tier = 0;
  for (const spec of DRIFT_TIERS) {
    if (chargeSeconds >= spec.chargeSeconds) tier = spec.tier;
  }
  return tier;
}

export function driftTierSpec(tier) {
  return DRIFT_TIERS.find((spec) => spec.tier === tier) || null;
}

export function stepDriftCharge(state, input, dt) {
  const wantDrift = input.driftHeld && input.steer !== 0
    && input.speedFraction >= DRIFT_RULES.minSpeedFraction;
  state.releasedTier = 0;
  if (state.releaseTimer > 0) state.releaseTimer -= dt;

  if (!state.active && wantDrift) {
    state.active = true;
    state.direction = Math.sign(input.steer);
    state.hopTimer = DRIFT_RULES.hopSeconds;
    state.charge = 0;
  }

  if (state.active) {
    if (state.hopTimer > 0) state.hopTimer -= dt;
    const steeringWithDrift = Math.sign(input.steer) === state.direction;
    const chargeRate = steeringWithDrift ? 1 : 0.55;
    state.charge += dt * chargeRate;
    state.tier = driftTierForCharge(state.charge);
    const targetSlip = state.direction * DRIFT_RULES.slipAngleMaxRad
      * Math.min(1, 0.45 + state.charge * 0.35);
    state.slipAngle += (targetSlip - state.slipAngle) * Math.min(1, dt * 9);

    if (!input.driftHeld || input.speedFraction < 0.18) {
      state.releasedTier = state.tier;
      state.releaseTimer = DRIFT_RULES.releaseGraceSeconds;
      state.active = false;
      state.charge = 0;
      state.tier = 0;
      state.direction = 0;
    }
  } else {
    state.slipAngle += (0 - state.slipAngle) * Math.min(1, dt * 7);
    if (Math.abs(state.slipAngle) < 0.001) state.slipAngle = 0;
  }
  return state;
}

export function driftTurnRate(state, steer) {
  if (!state.active) return steer;
  const counterSteering = Math.sign(steer) !== 0
    && Math.sign(steer) !== state.direction;
  const factor = counterSteering
    ? DRIFT_RULES.counterSteerWiden
    : DRIFT_RULES.inwardSteerTighten;
  return state.direction * factor;
}

export function driftSparkRate(state) {
  if (!state.active) return 0;
  return 14 + state.tier * 16 + Math.min(20, state.charge * 6);
}

export function driftChargeFraction(state) {
  const next = DRIFT_TIERS.find((spec) => spec.tier === state.tier + 1);
  if (!next) return 1;
  const prev = driftTierSpec(state.tier);
  const floor = prev ? prev.chargeSeconds : 0;
  return Math.max(0, Math.min(1,
    (state.charge - floor) / (next.chargeSeconds - floor)));
}
