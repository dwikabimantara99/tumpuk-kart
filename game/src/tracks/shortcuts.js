// TUMPUK shortcuts: two discoverable risk-reward cuts per circuit.
// A cut is entered near its spline fraction on the correct side while
// boosting; a tall cargo tower makes the same cut faster but riskier.

export const SHORTCUT_WINDOW = 0.018; // spline fraction either side
export const SHORTCUT_MIN_SPEED = 14; // metres per second to commit

function wrapDistance(a, b) {
  let d = Math.abs(a - b) % 1;
  if (d > 0.5) d = 1 - d;
  return d;
}

// Returns the shortcut whose entry window contains sFrac, else null.
export function shortcutAt(track, sFrac) {
  for (const cut of track.shortcuts) {
    if (wrapDistance(sFrac, cut.at) <= SHORTCUT_WINDOW) return cut;
  }
  return null;
}

// state: { speed, boostTier, lateral, roadHalfWidth, towerCrates }
export function canEnterShortcut(state, shortcut) {
  if (!shortcut) return { ok: false, reason: 'no-shortcut' };
  if (state.speed < SHORTCUT_MIN_SPEED) {
    return { ok: false, reason: 'too-slow' };
  }
  if (state.boostTier < shortcut.boostTier) {
    return { ok: false, reason: 'needs-boost' };
  }
  const onSide = Math.sign(state.lateral || 0) === shortcut.side;
  const nearEdge = Math.abs(state.lateral) > state.roadHalfWidth * 0.45;
  if (!onSide || !nearEdge) return { ok: false, reason: 'wrong-line' };
  return { ok: true, reason: 'committed' };
}

// Metres of racing distance a clean cut saves, scaled by boost tier.
export function shortcutGainMeters(track, shortcut) {
  const base = 26 + shortcut.boostTier * 14;
  const widthBonus = Math.max(0, track.roadWidth - 13) * 2;
  return base + widthBonus;
}

// Fraction of the lap the cut skips; checkpoints allow at most this.
export function shortcutSkipFraction(shortcut) {
  return 0.03 + shortcut.boostTier * 0.012;
}

// 0..1 chance the tower sheds a crate on the cut's rough surface.
// Clean apex driving before entry lowers it; height raises it.
export function shortcutTowerRisk(state, shortcut) {
  const height = Math.min(6, state.towerCrates || 0);
  let risk = 0.06 + height * 0.07 + shortcut.boostTier * 0.03;
  if (state.apexScore > 0.8) risk -= 0.08;
  if (state.boostTier > shortcut.boostTier) risk += 0.05;
  return Math.max(0.02, Math.min(0.85, risk));
}

// Deterministic resolution: roll is a seeded 0..1 value from the sim.
export function resolveShortcut(state, shortcut, roll) {
  const entry = canEnterShortcut(state, shortcut);
  if (!entry.ok) {
    return { entered: false, reason: entry.reason, gain: 0, shed: 0 };
  }
  const risk = shortcutTowerRisk(state, shortcut);
  const shed = roll < risk ? 1 : 0;
  return {
    entered: true,
    reason: shed ? 'cut-but-shed-crate' : 'clean-cut',
    gain: shortcutGainMeters(state.track, shortcut),
    skip: shortcutSkipFraction(shortcut),
    shed,
    risk,
  };
}

// HUD/minimap marker data for a shortcut, gold once discovered.
export function shortcutMarker(shortcut, discovered) {
  return {
    at: shortcut.at,
    side: shortcut.side,
    label: discovered ? shortcut.name : '???',
    color: discovered ? 0xf2c230 : 0x9aa3ad,
    dashed: !discovered,
  };
}

export function discoveredCount(track, discoveredNames) {
  let count = 0;
  for (const cut of track.shortcuts) {
    if (discoveredNames.includes(cut.name)) count += 1;
  }
  return count;
}
