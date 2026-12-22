// TUMPUK track edges: kerbs, fences and chevrons that stay readable
// at contact-sheet size. Every biome pairs a pale kerb with a saturated
// one so the road edge survives JPEG compression and grayscale.

export const EDGE_STYLES = {
  'caldera-day': {
    kerbA: 0xf6ead2,
    kerbB: 0xe2483d,
    kerbStripe: 4.5,
    fence: 0x8a5a3b,
    fencePost: 0x5d3d27,
    chevron: 0xffd23f,
    chevronBack: 0x1f2430,
    shoulder: 0x9c7a56,
    startLine: 0xffffff,
  },
  'lagoon-noon': {
    kerbA: 0xffffff,
    kerbB: 0x0e7c86,
    kerbStripe: 4.5,
    fence: 0xd9e6e2,
    fencePost: 0x3d6b6f,
    chevron: 0xff7a59,
    chevronBack: 0x123a42,
    shoulder: 0xe8d8ae,
    startLine: 0xffffff,
  },
  'palm-ash': {
    kerbA: 0xfff3d6,
    kerbB: 0x2e8b57,
    kerbStripe: 4.0,
    fence: 0x7a5230,
    fencePost: 0x4e3319,
    chevron: 0xffe066,
    chevronBack: 0x274435,
    shoulder: 0xb7a17e,
    startLine: 0xffffff,
  },
  'sulfur-gold': {
    kerbA: 0x2b2b2b,
    kerbB: 0xf2c230,
    kerbStripe: 4.0,
    fence: 0x4a4238,
    fencePost: 0x2e2a24,
    chevron: 0xf2c230,
    chevronBack: 0x141414,
    shoulder: 0xcbb26a,
    startLine: 0xffffff,
  },
};

export function edgeStyleFor(biomeId) {
  return EDGE_STYLES[biomeId] || EDGE_STYLES['caldera-day'];
}

// Kerb colour at a distance along the track: alternating blocks.
export function kerbColorAt(style, distanceMeters) {
  const block = Math.floor(distanceMeters / style.kerbStripe);
  return block % 2 === 0 ? style.kerbA : style.kerbB;
}

// Chevron boards warn before a corner; count grows with sharpness.
export function chevronSpec(style, cornerSharpness) {
  const count = cornerSharpness > 0.75 ? 3 : cornerSharpness > 0.45 ? 2 : 1;
  return {
    count,
    face: style.chevron,
    back: style.chevronBack,
    width: 2.2,
    height: 1.1,
    blink: cornerSharpness > 0.75,
  };
}

// Fence segments keep karts on the island; gaps mark shortcut mouths.
export function fenceSpec(style, isShortcutMouth) {
  return {
    rail: style.fence,
    post: style.fencePost,
    height: isShortcutMouth ? 0.35 : 0.9,
    rails: isShortcutMouth ? 1 : 2,
    gap: isShortcutMouth,
  };
}

// Start/finish gantry colours, high contrast in every biome.
export function gantrySpec(style) {
  return {
    beam: 0x1f2430,
    banner: style.chevron,
    bannerText: style.chevronBack,
    lampOff: 0x3a3f47,
    lampRed: 0xe2483d,
    lampGreen: 0x37c978,
    line: style.startLine,
  };
}

// Luminance gap between kerb pair; the grayscale readability gate.
export function kerbContrast(style) {
  const lum = (hex) => {
    const r = ((hex >> 16) & 255) / 255;
    const g = ((hex >> 8) & 255) / 255;
    const b = (hex & 255) / 255;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  return Math.abs(lum(style.kerbA) - lum(style.kerbB));
}

export function allEdgesPassContrast(minGap = 0.25) {
  return Object.values(EDGE_STYLES).every(
    (style) => kerbContrast(style) >= minGap,
  );
}
