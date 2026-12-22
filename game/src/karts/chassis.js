// Chassis proportions for the 3D kart builder. Every racer gets a distinct
// silhouette from the same authored parts: chunky nose, exposed wheels,
// seat and helmeted driver, rear spoiler and a LOW crate rack. The rack
// stays below 1.2x kart height so the cargo never hides the kart or the
// road from the chase camera; stack count is shown in the HUD instead.

export const KART_LENGTH = 3.1;
export const KART_WIDTH = 1.9;
export const KART_HEIGHT = 1.25;
export const MAX_STACK_VISUAL_HEIGHT = KART_HEIGHT * 1.2;

const SILHOUETTES = {
  sinta: { nose: 1.0, noseDrop: 0.32, spoiler: 0.9, wheel: 1.0, rack: 1.0, seatBack: 0.8 },
  bimo: { nose: 0.82, noseDrop: 0.22, spoiler: 1.25, wheel: 1.18, rack: 1.2, seatBack: 1.0 },
  laras: { nose: 1.18, noseDrop: 0.42, spoiler: 0.7, wheel: 0.88, rack: 0.8, seatBack: 0.65 },
  dewa: { nose: 0.95, noseDrop: 0.28, spoiler: 1.05, wheel: 1.05, rack: 1.1, seatBack: 0.9 },
  putri: { nose: 1.1, noseDrop: 0.38, spoiler: 0.82, wheel: 0.94, rack: 0.9, seatBack: 0.72 },
  agus: { nose: 0.88, noseDrop: 0.25, spoiler: 1.15, wheel: 1.12, rack: 1.15, seatBack: 0.95 },
  maya: { nose: 1.05, noseDrop: 0.35, spoiler: 0.95, wheel: 0.97, rack: 0.95, seatBack: 0.78 },
  rudi: { nose: 1.22, noseDrop: 0.45, spoiler: 1.0, wheel: 1.0, rack: 1.0, seatBack: 0.7 },
};

export function silhouetteFor(racerId) {
  return SILHOUETTES[racerId] || SILHOUETTES.sinta;
}

// Full part list with local offsets (x right, y up, z forward). The builder
// turns each entry into toon-shaded geometry; sizes are metres.
export function chassisParts(racerId) {
  const s = silhouetteFor(racerId);
  return [
    { part: 'floorPan', size: [1.55, 0.16, 2.7], at: [0, 0.32, 0] },
    { part: 'nose', size: [1.05, 0.42, 1.15 * s.nose], at: [0, 0.52 - s.noseDrop * 0.3, 1.05] },
    { part: 'noseTip', size: [0.72, 0.3, 0.5], at: [0, 0.44 - s.noseDrop * 0.35, 1.62 * s.nose] },
    { part: 'sidePodL', size: [0.42, 0.4, 1.5], at: [-0.78, 0.48, -0.1] },
    { part: 'sidePodR', size: [0.42, 0.4, 1.5], at: [0.78, 0.48, -0.1] },
    { part: 'seat', size: [0.78, 0.22, 0.8], at: [0, 0.62, -0.55] },
    { part: 'seatBack', size: [0.82, 0.85 * s.seatBack, 0.2], at: [0, 1.0, -0.95] },
    { part: 'driverTorso', size: [0.62, 0.72, 0.44], at: [0, 1.05, -0.62] },
    { part: 'driverHelmet', size: [0.52, 0.52, 0.52], at: [0, 1.62, -0.6] },
    { part: 'visor', size: [0.46, 0.2, 0.1], at: [0, 1.64, -0.32] },
    { part: 'steeringWheel', size: [0.56, 0.56, 0.08], at: [0, 1.02, 0.05] },
    { part: 'spoilerWing', size: [1.7 * s.spoiler, 0.09, 0.48], at: [0, 1.28, -1.5] },
    { part: 'spoilerPostL', size: [0.1, 0.55, 0.12], at: [-0.55, 0.98, -1.48] },
    { part: 'spoilerPostR', size: [0.1, 0.55, 0.12], at: [0.55, 0.98, -1.48] },
    { part: 'exhaustL', size: [0.16, 0.16, 0.42], at: [-0.34, 0.42, -1.55] },
    { part: 'exhaustR', size: [0.16, 0.16, 0.42], at: [0.34, 0.42, -1.55] },
    { part: 'crateRack', size: [1.15 * s.rack, 0.1, 0.85], at: [0, 0.86, -1.18] },
    { part: 'rackRailL', size: [0.07, 0.34, 0.85], at: [-0.58 * s.rack, 1.05, -1.18] },
    { part: 'rackRailR', size: [0.07, 0.34, 0.85], at: [0.58 * s.rack, 1.05, -1.18] },
  ];
}

export function wheelLayout(racerId) {
  const s = silhouetteFor(racerId);
  const frontR = 0.34 * s.wheel;
  const rearR = 0.42 * s.wheel;
  return [
    { corner: 'frontLeft', radius: frontR, width: 0.3, at: [-0.86, frontR, 1.02] },
    { corner: 'frontRight', radius: frontR, width: 0.3, at: [0.86, frontR, 1.02] },
    { corner: 'rearLeft', radius: rearR, width: 0.4, at: [-0.88, rearR, -1.05] },
    { corner: 'rearRight', radius: rearR, width: 0.4, at: [0.88, rearR, -1.05] },
  ];
}

// Crates render in two low columns on the rack; visual height is capped
// no matter how large the logical stack grows.
export function crateSlots(stack, racerId) {
  const s = silhouetteFor(racerId);
  const visible = Math.min(stack, 8);
  const slots = [];
  for (let i = 0; i < visible; i += 1) {
    const column = i % 2;
    const layer = Math.floor(i / 2);
    slots.push({
      index: i,
      size: [0.52 * s.rack, 0.3, 0.62],
      at: [column === 0 ? -0.29 * s.rack : 0.29 * s.rack, 1.06 + layer * 0.31, -1.18],
      topY: 1.06 + layer * 0.31 + 0.15,
    });
  }
  return slots;
}

export function stackVisualHeight(stack, racerId) {
  const slots = crateSlots(stack, racerId);
  if (slots.length === 0) return 0;
  return Math.min(MAX_STACK_VISUAL_HEIGHT, Math.max(...slots.map((slot) => slot.topY)));
}
