// TUMPUK racing lines: the apex line worth learning on every circuit.
// Hitting the apex stabilises the cargo tower, so the fast line and
// the safe line are the same line only when driven cleanly.

export const APEX_TOLERANCE = 2.4; // metres of lateral slack at apex
export const LINE_SAMPLES = 48;

// Lateral offset of the ideal line at a spline fraction. The line
// swings to the inside of each lobe and breathes on the straights.
export function apexOffsetAt(track, sFrac) {
  const theta = sFrac * Math.PI * 2;
  const swing = Math.sin(track.lobes * theta + track.phase);
  const breathe = 0.35 * Math.sin((track.lobes + 2) * theta + 1.3);
  const half = track.roadWidth / 2 - 1.6;
  return (swing * 0.78 + breathe) * half;
}

// 0..1 score for how close the kart's lateral offset is to the apex.
export function scoreApexLine(track, sFrac, lateral) {
  const target = apexOffsetAt(track, sFrac);
  const error = Math.abs(lateral - target);
  if (error >= APEX_TOLERANCE * 2) return 0;
  const t = 1 - error / (APEX_TOLERANCE * 2);
  return t * t * (3 - 2 * t); // smoothstep falloff
}

export function apexGrade(score) {
  if (score >= 0.9) return 'PERFECT APEX';
  if (score >= 0.7) return 'CLEAN LINE';
  if (score >= 0.45) return 'ON LINE';
  if (score >= 0.2) return 'WIDE';
  return 'OFF LINE';
}

// Tower sway damping earned on the apex: clean line, calm tower.
// Returns a multiplier for sway velocity, lower is calmer.
export function towerStabilityFactor(apexScore) {
  if (apexScore >= 0.9) return 0.35;
  if (apexScore >= 0.7) return 0.55;
  if (apexScore >= 0.45) return 0.8;
  return 1.15; // off line, the tower leans harder
}

// Extra top speed the line itself grants, before tower bonus.
export function lineSpeedBonus(apexScore) {
  return apexScore * apexScore * 2.2; // up to +2.2 m/s
}

// Sampled ideal-line points for minimap and ghost rendering.
// Returns [{ s, lateral }] around the whole lap.
export function racingLineSamples(track, samples = LINE_SAMPLES) {
  const out = [];
  for (let i = 0; i < samples; i += 1) {
    const s = i / samples;
    out.push({ s, lateral: apexOffsetAt(track, s) });
  }
  return out;
}

// Where the next apex sits ahead of sFrac, for HUD chevrons.
export function nextApexAhead(track, sFrac) {
  let best = null;
  for (let i = 1; i <= 24; i += 1) {
    const s = (sFrac + i / 96) % 1;
    const offset = apexOffsetAt(track, s);
    if (Math.abs(offset) > track.roadWidth * 0.3) {
      best = { s, lateral: offset, side: Math.sign(offset) };
      break;
    }
  }
  return best;
}

// Lap-time saving a perfect line is worth, for results flavour text.
export function lineLapSavingSeconds(track) {
  const corners = track.lobes * 2;
  return Math.round(corners * 0.32 * 10) / 10;
}
