// Item pickup boxes: rows of glowing crates laid across the track at fixed
// arc-length fractions. Driving through one rolls a comeback item for your
// position and stacks a crate; the box then sleeps before it respawns.

export const PICKUP_SPEC = Object.freeze({
  respawnSeconds: 6,
  collectRadius: 1.35,
  boxHeight: 1.1,
  spinSpeed: 2.4,
  bobHeight: 0.22,
  cratePerPickup: 1,
});

const ROW_FRACTIONS = Object.freeze([
  0.06, 0.16, 0.27, 0.38, 0.49, 0.60, 0.71, 0.82, 0.93,
]);
const LATERAL_SLOTS = Object.freeze([-0.55, -0.18, 0.18, 0.55]);

export function createPickupRow(fraction, rowIndex = 0) {
  return LATERAL_SLOTS.map((lateral, slot) => ({
    id: `pickup-${rowIndex}-${slot}`,
    fraction,
    lateral,
    active: true,
    respawnAt: 0,
    takenBy: null,
  }));
}

export function createPickupField(rowFractions = ROW_FRACTIONS) {
  const field = [];
  rowFractions.forEach((fraction, index) => {
    field.push(...createPickupRow(fraction, index));
  });
  return field;
}

export function pickupWorldPoint(pickup, trackPointAt, halfWidth = 6) {
  const centre = trackPointAt(pickup.fraction);
  const sideX = Math.cos(centre.heading || 0);
  const sideZ = -Math.sin(centre.heading || 0);
  const offset = pickup.lateral * halfWidth;
  return {
    x: centre.x + sideX * offset,
    y: (centre.y || 0) + PICKUP_SPEC.boxHeight,
    z: centre.z + sideZ * offset,
    heading: centre.heading || 0,
  };
}

export function pickupBobOffset(pickup, now) {
  const phase = (pickup.fraction * 40 + pickup.lateral * 3) % (Math.PI * 2);
  return Math.sin(now * 2.1 + phase) * PICKUP_SPEC.bobHeight;
}

export function pickupSpinAngle(pickup, now) {
  return (now * PICKUP_SPEC.spinSpeed + pickup.fraction * 9) % (Math.PI * 2);
}

export function refreshPickups(field, now) {
  let revived = 0;
  for (const pickup of field) {
    if (!pickup.active && now >= pickup.respawnAt) {
      pickup.active = true;
      pickup.takenBy = null;
      revived += 1;
    }
  }
  return revived;
}

export function tryCollectPickup(field, kart, trackPointAt, now, halfWidth = 6) {
  refreshPickups(field, now);
  for (const pickup of field) {
    if (!pickup.active) continue;
    const point = pickupWorldPoint(pickup, trackPointAt, halfWidth);
    const dx = (kart.x || 0) - point.x;
    const dz = (kart.z || 0) - point.z;
    const reach = PICKUP_SPEC.collectRadius + (kart.radius || 0.8);
    if (dx * dx + dz * dz <= reach * reach) {
      pickup.active = false;
      pickup.takenBy = kart.id || 'kart';
      pickup.respawnAt = now + PICKUP_SPEC.respawnSeconds;
      return pickup;
    }
  }
  return null;
}

export function activePickupCount(field) {
  return field.reduce((sum, pickup) => sum + (pickup.active ? 1 : 0), 0);
}

export function nearestActivePickup(field, kart, trackPointAt, halfWidth = 6) {
  let best = null;
  let bestDistance = Infinity;
  for (const pickup of field) {
    if (!pickup.active) continue;
    const point = pickupWorldPoint(pickup, trackPointAt, halfWidth);
    const dx = (kart.x || 0) - point.x;
    const dz = (kart.z || 0) - point.z;
    const distance = dx * dx + dz * dz;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = pickup;
    }
  }
  return best;
}
