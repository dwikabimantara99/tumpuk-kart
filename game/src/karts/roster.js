// TUMPUK racer roster: eight original spice-port drivers, high-contrast
// liveries and honest stat spreads. Stats are multipliers around 1.0 and
// feed physics.js directly; nothing here is display-only decoration.

export const RACER_COUNT = 8;

export const RACERS = [
  {
    id: 'sinta',
    name: 'Sinta',
    number: 7,
    color: 0xe23b2e,
    colorCss: '#e23b2e',
    accentCss: '#ffd23f',
    homePort: 'Kala Spice Dock',
    trait: 'balanced dock sprinter',
    topSpeed: 1.02,
    accel: 1.05,
    grip: 1.0,
    weight: 1.0,
    driftCharge: 1.05,
  },
  {
    id: 'bimo',
    name: 'Bimo',
    number: 12,
    color: 0x2456d6,
    colorCss: '#2456d6',
    accentCss: '#ffffff',
    homePort: 'North Breakwater',
    trait: 'heavy crate hauler',
    topSpeed: 1.06,
    accel: 0.92,
    grip: 0.94,
    weight: 1.28,
    driftCharge: 0.9,
  },
  {
    id: 'laras',
    name: 'Laras',
    number: 3,
    color: 0xffc400,
    colorCss: '#ffc400',
    accentCss: '#1c2430',
    homePort: 'Palm Ferry Steps',
    trait: 'featherweight corner dancer',
    topSpeed: 0.97,
    accel: 1.12,
    grip: 1.14,
    weight: 0.82,
    driftCharge: 1.22,
  },
  {
    id: 'dewa',
    name: 'Dewa',
    number: 21,
    color: 0x159947,
    colorCss: '#159947',
    accentCss: '#ffe9a8',
    homePort: 'Volcano Glassworks',
    trait: 'steady long-haul carrier',
    topSpeed: 1.04,
    accel: 0.98,
    grip: 1.04,
    weight: 1.1,
    driftCharge: 0.96,
  },
  {
    id: 'putri',
    name: 'Putri',
    number: 5,
    color: 0x8b2fc9,
    colorCss: '#8b2fc9',
    accentCss: '#7df0d4',
    homePort: 'Lantern Market',
    trait: 'slippery night-market gambler',
    topSpeed: 1.0,
    accel: 1.08,
    grip: 0.9,
    weight: 0.9,
    driftCharge: 1.3,
  },
  {
    id: 'agus',
    name: 'Agus',
    number: 18,
    color: 0xff7a1a,
    colorCss: '#ff7a1a',
    accentCss: '#26324a',
    homePort: 'Salt Pan Flats',
    trait: 'brute launch specialist',
    topSpeed: 0.99,
    accel: 1.18,
    grip: 0.96,
    weight: 1.16,
    driftCharge: 0.88,
  },
  {
    id: 'maya',
    name: 'Maya',
    number: 9,
    color: 0x00a8b5,
    colorCss: '#00a8b5',
    accentCss: '#fff3c4',
    homePort: 'Coral Channel',
    trait: 'precise apex reader',
    topSpeed: 1.01,
    accel: 1.0,
    grip: 1.18,
    weight: 0.95,
    driftCharge: 1.12,
  },
  {
    id: 'rudi',
    name: 'Rudi',
    number: 30,
    color: 0xf2f0e6,
    colorCss: '#f2f0e6',
    accentCss: '#d92638',
    homePort: 'Old Customs Yard',
    trait: 'top-speed veteran',
    topSpeed: 1.1,
    accel: 0.9,
    grip: 0.92,
    weight: 1.05,
    driftCharge: 0.94,
  },
];

export function racerByIndex(index) {
  const wrapped = ((index % RACER_COUNT) + RACER_COUNT) % RACER_COUNT;
  return RACERS[wrapped];
}

export function racerById(id) {
  return RACERS.find((racer) => racer.id === id) || RACERS[0];
}

// A single comparable rating so menus and AI seeding can rank the field
// without pretending one stat tells the whole story.
export function racerRating(racer) {
  const pace = racer.topSpeed * 0.34 + racer.accel * 0.24;
  const control = racer.grip * 0.22 + racer.driftCharge * 0.2;
  return Math.round((pace + control) * 100) / 100;
}

export function rosterSummary() {
  return RACERS.map(
    (racer) => `#${racer.number} ${racer.name} (${racer.trait}, rating ${racerRating(racer)})`,
  );
}
