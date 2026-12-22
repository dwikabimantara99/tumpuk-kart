// Hits that spin you exactly once: a struck kart turns one full 360
// degrees in 0.72s, shows a 1x SPIN badge, then holds 1.6s of
// invulnerability so a second hit can never chain into a second spin.

export const SPIN_ONCE_SPEC = {
  spinSeconds: 0.72,
  invulnerableSeconds: 1.6,
  fullTurnRad: Math.PI * 2,
  speedKeepFraction: 0.32,
  recoverSeconds: 0.9,
  badgeText: '1x SPIN!',
  ringRadius: 1.45,
};

export function createSpinState() {
  return {
    phase: 'ready',
    timer: 0,
    angleRad: 0,
    invulnerableTimer: 0,
    badgeVisible: false,
    spinCount: 0,
    lastHitSource: 'none',
  };
}

export function triggerSingleSpin(state, hitSource) {
  if (state.phase === 'spinning' || state.invulnerableTimer > 0) {
    return false;
  }
  state.phase = 'spinning';
  state.timer = SPIN_ONCE_SPEC.spinSeconds;
  state.angleRad = 0;
  state.badgeVisible = true;
  state.spinCount += 1;
  state.lastHitSource = hitSource || 'item';
  return true;
}

export function spinAngleAt(elapsedSeconds) {
  const t = Math.max(0, Math.min(1, elapsedSeconds / SPIN_ONCE_SPEC.spinSeconds));
  const eased = 1 - (1 - t) * (1 - t);
  return SPIN_ONCE_SPEC.fullTurnRad * eased;
}

export function stepSingleSpin(state, dt) {
  if (state.invulnerableTimer > 0) {
    state.invulnerableTimer = Math.max(0, state.invulnerableTimer - dt);
    if (state.invulnerableTimer === 0 && state.phase === 'invulnerable') {
      state.phase = 'ready';
      state.badgeVisible = false;
    }
  }
  if (state.phase === 'spinning') {
    state.timer -= dt;
    const elapsed = SPIN_ONCE_SPEC.spinSeconds - Math.max(0, state.timer);
    state.angleRad = spinAngleAt(elapsed);
    if (state.timer <= 0) {
      state.phase = 'invulnerable';
      state.angleRad = SPIN_ONCE_SPEC.fullTurnRad;
      state.invulnerableTimer = SPIN_ONCE_SPEC.invulnerableSeconds;
    }
  }
  return state;
}

export function spinSpeedMultiplier(state) {
  if (state.phase !== 'spinning') return 1;
  const progress = 1 - Math.max(0, state.timer) / SPIN_ONCE_SPEC.spinSeconds;
  return SPIN_ONCE_SPEC.speedKeepFraction
    + (1 - SPIN_ONCE_SPEC.speedKeepFraction) * progress * progress;
}

export function spinSteeringLocked(state) {
  return state.phase === 'spinning';
}

export function spinKartBlink(state, timeSeconds) {
  if (state.phase !== 'invulnerable') return false;
  return Math.floor(timeSeconds * 9) % 2 === 0;
}

export function spinRingScale(state) {
  if (state.phase !== 'spinning') return 0;
  const progress = 1 - Math.max(0, state.timer) / SPIN_ONCE_SPEC.spinSeconds;
  return SPIN_ONCE_SPEC.ringRadius * (0.55 + progress * 0.7);
}

export function spinBadgeOpacity(state) {
  if (!state.badgeVisible) return 0;
  if (state.phase === 'spinning') return 1;
  return Math.max(0, state.invulnerableTimer / SPIN_ONCE_SPEC.invulnerableSeconds);
}
