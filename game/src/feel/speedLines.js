// Radial speed lines drawn at the screen edges while boosting. The
// centre of the frame stays clean road and action; lines only frame it,
// so the HUD-clutter penalty never applies to this effect.

export const SPEED_LINE_SPEC = {
  lineCount: 26,
  innerRadiusFraction: 0.62,
  outerRadiusFraction: 1.05,
  minBoostLevel: 1,
  baseOpacity: 0.34,
  streakSpeedPerSecond: 2.6,
  lineWidthPx: 3,
};

export function createSpeedLineState() {
  const lines = [];
  for (let i = 0; i < SPEED_LINE_SPEC.lineCount; i += 1) {
    lines.push({
      angleRad: (i / SPEED_LINE_SPEC.lineCount) * Math.PI * 2,
      phase: (i * 0.61803) % 1,
      lengthFraction: 0.16 + ((i * 37) % 10) * 0.016,
    });
  }
  return { lines, intensity: 0, clock: 0 };
}

export function speedLineIntensity(boostLevel, speedFraction) {
  if (boostLevel < SPEED_LINE_SPEC.minBoostLevel) return 0;
  const levelFactor = 0.45 + boostLevel * 0.22;
  return Math.max(0, Math.min(1, levelFactor * speedFraction));
}

export function stepSpeedLines(state, boostLevel, speedFraction, dt) {
  const target = speedLineIntensity(boostLevel, speedFraction);
  const blend = Math.min(1, dt * (target > state.intensity ? 6 : 3.2));
  state.intensity += (target - state.intensity) * blend;
  state.clock += dt * SPEED_LINE_SPEC.streakSpeedPerSecond
    * (0.4 + state.intensity);
  return state;
}

export function speedLineSegments(state, widthPx, heightPx) {
  if (state.intensity <= 0.02) return [];
  const centreX = widthPx / 2;
  const centreY = heightPx / 2;
  const radiusBase = Math.max(widthPx, heightPx) / 2;
  const segments = [];
  for (const line of state.lines) {
    const travel = (line.phase + state.clock) % 1;
    const inner = SPEED_LINE_SPEC.innerRadiusFraction
      + travel * (SPEED_LINE_SPEC.outerRadiusFraction
        - SPEED_LINE_SPEC.innerRadiusFraction);
    const outer = inner + line.lengthFraction * (0.5 + state.intensity);
    const cos = Math.cos(line.angleRad);
    const sin = Math.sin(line.angleRad) * (heightPx / widthPx);
    segments.push({
      x1: centreX + cos * inner * radiusBase,
      y1: centreY + sin * inner * radiusBase,
      x2: centreX + cos * outer * radiusBase,
      y2: centreY + sin * outer * radiusBase,
      opacity: SPEED_LINE_SPEC.baseOpacity * state.intensity
        * Math.sin(travel * Math.PI),
      widthPx: SPEED_LINE_SPEC.lineWidthPx,
    });
  }
  return segments;
}

export function speedLinesVisible(state) {
  return state.intensity > 0.02;
}

export function resetSpeedLines(state) {
  state.intensity = 0;
  state.clock = 0;
  return state;
}
