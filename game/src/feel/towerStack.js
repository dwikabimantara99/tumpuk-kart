// TUMPUK signature hook: every pickup stacks one spice crate on a low
// rack behind the kart. The stack is capped at 1.2x kart height so it
// never hides the kart or the road from the chase camera; the count
// lives in the HUD. Taller stack, faster kart, harder sway.

export const TOWER_STACK_SPEC = {
  maxCrates: 6,
  crateHeight: 0.21,
  maxVisualHeightOverKart: 1.2,
  speedBonusPerCrate: 0.028,
  swayPerLateralAccel: 0.16,
  swaySpring: 26,
  swayDamping: 5.2,
  toppleSwayRad: 0.58,
  roughCornerLateralLimit: 7.4,
  apexSteadyBonus: 0.45,
  crateColors: [0xd94f30, 0xe8a13a, 0x3f9e57, 0x2e7fc2, 0x8a4fc9, 0xd9c23a],
};

export function createTowerState() {
  return {
    crates: 0,
    swayRad: 0,
    swayVelocity: 0,
    toppledCrates: 0,
    totalStacked: 0,
    lastToppleReason: 'none',
    wobbleTimer: 0,
  };
}

export function stackCrate(state) {
  if (state.crates >= TOWER_STACK_SPEC.maxCrates) return false;
  state.crates += 1;
  state.totalStacked += 1;
  state.wobbleTimer = 0.35;
  state.swayVelocity += 0.55;
  return true;
}

export function towerVisualHeight(state, kartHeight) {
  const raw = state.crates * TOWER_STACK_SPEC.crateHeight;
  return Math.min(raw, kartHeight * TOWER_STACK_SPEC.maxVisualHeightOverKart);
}

export function towerSpeedMultiplier(state) {
  return 1 + state.crates * TOWER_STACK_SPEC.speedBonusPerCrate;
}

export function towerSwayTarget(lateralAccel, crates, onApexLine) {
  if (crates === 0) return 0;
  const heightFactor = 0.45 + crates * 0.16;
  const steady = onApexLine ? 1 - TOWER_STACK_SPEC.apexSteadyBonus : 1;
  return -lateralAccel * TOWER_STACK_SPEC.swayPerLateralAccel
    * heightFactor * steady;
}

export function stepTowerSway(state, lateralAccel, onApexLine, dt) {
  const target = towerSwayTarget(lateralAccel, state.crates, onApexLine);
  const springForce = (target - state.swayRad) * TOWER_STACK_SPEC.swaySpring;
  const dampingForce = -state.swayVelocity * TOWER_STACK_SPEC.swayDamping;
  state.swayVelocity += (springForce + dampingForce) * dt;
  state.swayRad += state.swayVelocity * dt;
  if (state.wobbleTimer > 0) state.wobbleTimer -= dt;
  return state;
}

export function towerToppleRisk(state, lateralAccel) {
  if (state.crates === 0) return 0;
  const swayRisk = Math.abs(state.swayRad) / TOWER_STACK_SPEC.toppleSwayRad;
  const cornerRisk = Math.abs(lateralAccel)
    / (TOWER_STACK_SPEC.roughCornerLateralLimit + (6 - state.crates) * 0.9);
  return Math.max(swayRisk, cornerRisk);
}

export function toppleTower(state, reason) {
  const lost = state.crates;
  state.toppledCrates += lost;
  state.crates = 0;
  state.swayRad = 0;
  state.swayVelocity = 0;
  state.lastToppleReason = reason || 'hit';
  return lost;
}

export function checkTowerTopple(state, lateralAccel, wasHit) {
  if (state.crates === 0) return 0;
  if (wasHit) return toppleTower(state, 'hit');
  if (towerToppleRisk(state, lateralAccel) >= 1) {
    return toppleTower(state, 'rough-corner');
  }
  return 0;
}

export function towerCrateColor(crateIndex) {
  const colors = TOWER_STACK_SPEC.crateColors;
  return colors[crateIndex % colors.length];
}

export function towerHudLabel(state) {
  return 'CRATES ' + state.crates + '/' + TOWER_STACK_SPEC.maxCrates;
}
