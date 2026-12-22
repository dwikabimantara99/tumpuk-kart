// Rival drivers: each follows a racing line with a personal offset, brakes
// for curvature, takes shortcuts when brave, and uses items with intent.
// Rubber-banding is gentle and capped so the pack stays honest: leaders
// are never slowed below their own pace, trailers get a small tow.

export const AI_PROFILES = [
  { id: 'sinta', skill: 0.94, aggression: 0.55, lineOffset: -0.6, shortcutCourage: 0.6 },
  { id: 'bimo', skill: 0.9, aggression: 0.8, lineOffset: 0.9, shortcutCourage: 0.45 },
  { id: 'laras', skill: 0.96, aggression: 0.4, lineOffset: -1.1, shortcutCourage: 0.75 },
  { id: 'dewa', skill: 0.92, aggression: 0.5, lineOffset: 0.3, shortcutCourage: 0.55 },
  { id: 'putri', skill: 0.93, aggression: 0.7, lineOffset: 1.3, shortcutCourage: 0.85 },
  { id: 'agus', skill: 0.88, aggression: 0.9, lineOffset: -0.2, shortcutCourage: 0.5 },
  { id: 'maya', skill: 0.97, aggression: 0.45, lineOffset: -0.9, shortcutCourage: 0.7 },
  { id: 'rudi', skill: 0.91, aggression: 0.65, lineOffset: 0.6, shortcutCourage: 0.4 },
];

export function profileFor(racerId) {
  return AI_PROFILES.find((profile) => profile.id === racerId) || AI_PROFILES[0];
}

// Ideal lateral position: swing wide before a corner, clip the apex, run
// wide on exit. curvatureAhead is signed; apexSide follows its sign.
export function racingLineTarget(curvatureAhead, profile, wobbleSeed, time) {
  const cornerStrength = Math.min(1, Math.abs(curvatureAhead) * 55);
  const apex = -Math.sign(curvatureAhead || 1) * 4.6 * cornerStrength;
  const wobble = Math.sin(time * 0.7 + wobbleSeed * 9.1) * 0.35;
  const target = apex + profile.lineOffset * (1 - cornerStrength * 0.6) + wobble;
  return Math.max(-5.8, Math.min(5.8, target));
}

export function aiSteer(state, targetLateral) {
  const error = targetLateral - state.lateral;
  return Math.max(-1, Math.min(1, error * 0.42));
}

export function aiThrottle(state, curvatureAhead, profile) {
  const cornerLoad = Math.abs(curvatureAhead) * state.speed * state.speed;
  const brakePoint = 46 * profile.skill;
  if (cornerLoad > brakePoint * 1.35) return { throttle: 0.25, brake: 0.7 };
  if (cornerLoad > brakePoint) return { throttle: 0.72, brake: 0 };
  return { throttle: 1, brake: 0 };
}

export function aiWantsDrift(curvatureAhead, state, profile) {
  return Math.abs(curvatureAhead) > 0.011 && state.speed > 20 && profile.skill > 0.89;
}

// Gentle tow: at most +6% pace when far behind, fading to zero in the
// pack, and never a penalty for leading.
export function rubberBandFactor(gapToLeaderMetres) {
  if (gapToLeaderMetres < 25) return 1;
  const tow = Math.min(0.06, (gapToLeaderMetres - 25) * 0.00045);
  return 1 + tow;
}

export function aiShouldShortcut(profile, stack, randomValue) {
  const stackFear = Math.min(0.35, stack * 0.045);
  return randomValue < profile.shortcutCourage - stackFear;
}

// Item intent: fire forward only with a target in range, drop behind when
// chased closely, shield when a threat is telegraphed, boost on straights.
export function aiItemDecision(context) {
  const { itemKind, gapAhead, gapBehind, threatIncoming, onStraight, randomValue, profile } = context;
  if (!itemKind) return 'hold';
  if (itemKind === 'shield') return threatIncoming ? 'use' : 'hold';
  if (itemKind === 'boost') return onStraight ? 'use' : 'hold';
  if (itemKind === 'projectile') {
    return gapAhead > 4 && gapAhead < 42 && randomValue < 0.35 + profile.aggression * 0.5
      ? 'use'
      : 'hold';
  }
  if (itemKind === 'mine') return gapBehind > 0 && gapBehind < 16 ? 'use' : 'hold';
  if (itemKind === 'comeback') return gapAhead > 30 ? 'use' : 'hold';
  return randomValue < 0.3 ? 'use' : 'hold';
}

export function aiInput(state, env, profile, time, wobbleSeed) {
  const target = racingLineTarget(env.curvatureAhead, profile, wobbleSeed, time);
  const pedals = aiThrottle(state, env.curvatureAhead, profile);
  return {
    throttle: pedals.throttle,
    brake: pedals.brake,
    steer: aiSteer(state, target),
    driftHeld: aiWantsDrift(env.curvatureAhead, state, profile),
    targetLateral: target,
  };
}
