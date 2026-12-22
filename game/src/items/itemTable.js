// TUMPUK item catalogue: nine original spice-route tools, no borrowed names.
// Each entry carries its HUD glyph, colour, role and tower interaction so the
// race layer can render and resolve items from one honest table.

export const ITEM_KIND = Object.freeze({
  DEFENSE: 'defense',
  ATTACK: 'attack',
  BOOST: 'boost',
  COMEBACK: 'comeback',
});

export const ITEM_TABLE = Object.freeze([
  Object.freeze({
    id: 'prism-shield',
    name: 'Prism Shield',
    glyph: '◇',
    color: '#7fe7ff',
    kind: ITEM_KIND.DEFENSE,
    towerEffect: 'protects-stack',
    duration: 9,
    blurb: 'A faceted bubble that eats one hit and keeps the tower standing.',
  }),
  Object.freeze({
    id: 'anchor-mine',
    name: 'Anchor Mine',
    glyph: '⚓',
    color: '#ffd166',
    kind: ITEM_KIND.DEFENSE,
    towerEffect: 'drops-behind',
    duration: 14,
    blurb: 'A harbour anchor dropped on the racing line; rivals spin once.',
  }),
  Object.freeze({
    id: 'spark-cell',
    name: 'Spark Cell',
    glyph: '✦',
    color: '#ffe45e',
    kind: ITEM_KIND.BOOST,
    towerEffect: 'adds-crate',
    duration: 1.6,
    blurb: 'A charged cell: short turbo and one crate lands on the stack.',
  }),
  Object.freeze({
    id: 'pulse-dart',
    name: 'Pulse Dart',
    glyph: '➤',
    color: '#ff8fa3',
    kind: ITEM_KIND.ATTACK,
    towerEffect: 'topples-rival',
    duration: 0,
    blurb: 'A straight telegraphed dart that spins the kart ahead once.',
  }),
  Object.freeze({
    id: 'ricochet-disc',
    name: 'Ricochet Disc',
    glyph: '◎',
    color: '#c3a6ff',
    kind: ITEM_KIND.ATTACK,
    towerEffect: 'topples-rival',
    duration: 0,
    blurb: 'A bouncing disc that ricochets off kerbs hunting the pack.',
  }),
  Object.freeze({
    id: 'twin-surge',
    name: 'Twin Surge',
    glyph: '»',
    color: '#8affc1',
    kind: ITEM_KIND.BOOST,
    towerEffect: 'adds-crate',
    duration: 2.4,
    blurb: 'Two chained turbos with a crate delivered between them.',
  }),
  Object.freeze({
    id: 'slipstream-tether',
    name: 'Slipstream Tether',
    glyph: '∿',
    color: '#6ee7ff',
    kind: ITEM_KIND.COMEBACK,
    towerEffect: 'steadies-stack',
    duration: 3.2,
    blurb: 'A tow line of wind that drags you toward the two karts ahead.',
  }),
  Object.freeze({
    id: 'storm-ring',
    name: 'Storm Ring',
    glyph: '◉',
    color: '#ffb35c',
    kind: ITEM_KIND.COMEBACK,
    towerEffect: 'topples-nearby',
    duration: 0.9,
    blurb: 'A shockwave ring that spins every rival within one kart length.',
  }),
  Object.freeze({
    id: 'apex-overdrive',
    name: 'Apex Overdrive',
    glyph: '▲',
    color: '#ff5d8f',
    kind: ITEM_KIND.COMEBACK,
    towerEffect: 'locks-stack',
    duration: 4.5,
    blurb: 'Overdrive that ignores rough ground and locks the tower upright.',
  }),
]);

const ITEM_BY_ID = new Map(ITEM_TABLE.map((item) => [item.id, item]));

export function itemById(id) {
  return ITEM_BY_ID.get(id) || null;
}

export function itemsOfKind(kind) {
  return ITEM_TABLE.filter((item) => item.kind === kind);
}

export function isComebackItem(id) {
  const item = itemById(id);
  return Boolean(item) && item.kind === ITEM_KIND.COMEBACK;
}

export function itemHudLabel(id) {
  const item = itemById(id);
  if (!item) return '';
  return `${item.glyph} ${item.name.toUpperCase()}`;
}

export function itemAccentColor(id) {
  const item = itemById(id);
  return item ? item.color : '#ffffff';
}
