// TUMPUK track atlas: eight original volcanic-island circuits, daytime.
// Each track is pure data: a closed spline is derived from harmonic
// parameters, so the same seed always rebuilds the same circuit.

export const TRACK_ATLAS = [
  {
    id: 'caldera-rim', name: 'Caldera Rim', biome: 'caldera-day', seed: 1101,
    baseRadius: 118, lobes: 3, lobeAmp: 0.22, lobeAmp2: 0.07, phase: 0.4,
    squash: 0.82, elevAmp: 7.5, elevFreq: 2, roadWidth: 15, laps: 3,
    kerbA: 0xf6ead2, kerbB: 0xe2483d, asphalt: 0x3a4149,
    shortcuts: [
      { at: 0.31, side: -1, boostTier: 1, name: 'Ash Chute' },
      { at: 0.74, side: 1, boostTier: 2, name: 'Rim Gap' },
    ],
  },
  {
    id: 'lagoon-causeway', name: 'Lagoon Causeway', biome: 'lagoon-noon', seed: 2202,
    baseRadius: 104, lobes: 2, lobeAmp: 0.3, lobeAmp2: 0.1, phase: 1.7,
    squash: 0.68, elevAmp: 2.5, elevFreq: 3, roadWidth: 16, laps: 3,
    kerbA: 0xffffff, kerbB: 0x0e7c86, asphalt: 0x40474f,
    shortcuts: [
      { at: 0.22, side: 1, boostTier: 1, name: 'Jetty Cut' },
      { at: 0.63, side: -1, boostTier: 1, name: 'Salt Flat Run' },
    ],
  },
  {
    id: 'palm-ash-loop', name: 'Palm Ash Loop', biome: 'palm-ash', seed: 3303,
    baseRadius: 96, lobes: 4, lobeAmp: 0.18, lobeAmp2: 0.09, phase: 2.9,
    squash: 0.9, elevAmp: 4.0, elevFreq: 4, roadWidth: 14, laps: 3,
    kerbA: 0xfff3d6, kerbB: 0x2e8b57, asphalt: 0x3d3a36,
    shortcuts: [
      { at: 0.18, side: -1, boostTier: 2, name: 'Grove Tunnel' },
      { at: 0.57, side: 1, boostTier: 1, name: 'Ash Berm Jump' },
    ],
  },
  {
    id: 'sulfur-terraces', name: 'Sulfur Terraces', biome: 'sulfur-gold', seed: 4404,
    baseRadius: 126, lobes: 3, lobeAmp: 0.26, lobeAmp2: 0.05, phase: 5.1,
    squash: 0.76, elevAmp: 9.0, elevFreq: 2, roadWidth: 15, laps: 3,
    kerbA: 0x2b2b2b, kerbB: 0xf2c230, asphalt: 0x45403a,
    shortcuts: [
      { at: 0.4, side: 1, boostTier: 2, name: 'Terrace Drop' },
      { at: 0.82, side: -1, boostTier: 1, name: 'Vent Alley' },
    ],
  },
  {
    id: 'basalt-bridges', name: 'Basalt Bridges', biome: 'caldera-day', seed: 5505,
    baseRadius: 132, lobes: 5, lobeAmp: 0.16, lobeAmp2: 0.08, phase: 0.9,
    squash: 0.86, elevAmp: 6.0, elevFreq: 5, roadWidth: 14, laps: 3,
    kerbA: 0xf6ead2, kerbB: 0x33415c, asphalt: 0x363c44,
    shortcuts: [
      { at: 0.27, side: 1, boostTier: 2, name: 'Column Span' },
      { at: 0.69, side: -1, boostTier: 2, name: 'Falls Underpass' },
    ],
  },
  {
    id: 'coral-switchbacks', name: 'Coral Switchbacks', biome: 'lagoon-noon', seed: 6606,
    baseRadius: 92, lobes: 6, lobeAmp: 0.2, lobeAmp2: 0.06, phase: 3.6,
    squash: 0.94, elevAmp: 5.5, elevFreq: 6, roadWidth: 13, laps: 3,
    kerbA: 0xffffff, kerbB: 0xff7a59, asphalt: 0x3f4650,
    shortcuts: [
      { at: 0.15, side: 1, boostTier: 1, name: 'Reef Notch' },
      { at: 0.52, side: -1, boostTier: 2, name: 'Tide Gate' },
    ],
  },
  {
    id: 'spice-market-mile', name: 'Spice Market Mile', biome: 'palm-ash', seed: 7707,
    baseRadius: 100, lobes: 2, lobeAmp: 0.34, lobeAmp2: 0.12, phase: 4.4,
    squash: 0.62, elevAmp: 1.8, elevFreq: 2, roadWidth: 17, laps: 3,
    kerbA: 0xfff3d6, kerbB: 0xb23a48, asphalt: 0x423f3a,
    shortcuts: [
      { at: 0.36, side: -1, boostTier: 1, name: 'Market Arcade' },
      { at: 0.78, side: 1, boostTier: 1, name: 'Warehouse Yard' },
    ],
  },
  {
    id: 'obsidian-crown', name: 'Obsidian Crown', biome: 'sulfur-gold', seed: 8808,
    baseRadius: 140, lobes: 4, lobeAmp: 0.24, lobeAmp2: 0.09, phase: 2.2,
    squash: 0.8, elevAmp: 11.0, elevFreq: 3, roadWidth: 15, laps: 3,
    kerbA: 0x1f2430, kerbB: 0xf2c230, asphalt: 0x2f333b,
    shortcuts: [
      { at: 0.24, side: -1, boostTier: 3, name: 'Crown Breach' },
      { at: 0.66, side: 1, boostTier: 2, name: 'Glass Ramp' },
    ],
  },
];

export function trackById(id) {
  for (const track of TRACK_ATLAS) {
    if (track.id === id) return track;
  }
  return TRACK_ATLAS[0];
}

// Closed loop of n points [x, z, elevation], deterministic harmonics.
// The first point is not repeated; callers wrap with modulo n.
export function trackControlPoints(track, n = 96) {
  const points = [];
  for (let i = 0; i < n; i += 1) {
    const theta = (i / n) * Math.PI * 2;
    const wobble =
      1 +
      track.lobeAmp * Math.sin(track.lobes * theta + track.phase) +
      track.lobeAmp2 * Math.sin((track.lobes + 3) * theta + track.phase * 1.7);
    const radius = track.baseRadius * wobble;
    const x = Math.cos(theta) * radius;
    const z = Math.sin(theta) * radius * track.squash;
    const elev =
      track.elevAmp * Math.sin(track.elevFreq * theta + track.phase * 0.6) +
      track.elevAmp * 0.35 * Math.sin((track.elevFreq + 2) * theta);
    points.push([x, z, elev]);
  }
  return points;
}

export function trackLengthApprox(track, n = 192) {
  const points = trackControlPoints(track, n);
  let total = 0;
  for (let i = 0; i < n; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % n];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const dy = b[2] - a[2];
    total += Math.sqrt(dx * dx + dz * dz + dy * dy);
  }
  return total;
}

export function trackDirectionLabel(reversed) {
  return reversed ? 'Reverse' : 'Forward';
}

// Total distinct layouts the atlas honestly provides: 8 x 2 directions.
export const TRACK_LAYOUT_COUNT = TRACK_ATLAS.length * 2;
