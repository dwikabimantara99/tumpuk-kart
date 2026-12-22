// Item telegraphs: every threat announces itself 1.5 seconds before it can
// land, with an arc on the road and a shrinking ring on the target point, so
// hits always read before they happen and a tall tower can still be saved.

export const TELEGRAPH_SPEC = Object.freeze({
  warnSeconds: 1.5,
  arcHeight: 2.4,
  ringStartRadius: 3.2,
  ringEndRadius: 0.9,
  dangerColor: '#ff4747',
  warnColor: '#ffb35c',
  safeColor: '#8affc1',
});

export function createTelegraph(origin, target, itemId, now = 0) {
  return {
    itemId: itemId || 'pulse-dart',
    origin: { x: origin.x || 0, y: origin.y || 0, z: origin.z || 0 },
    target: { x: target.x || 0, y: target.y || 0, z: target.z || 0 },
    bornAt: now,
    warnSeconds: TELEGRAPH_SPEC.warnSeconds,
    resolved: false,
  };
}

export function telegraphProgress(telegraph, now) {
  if (!telegraph) return 1;
  const elapsed = Math.max(0, now - telegraph.bornAt);
  return Math.min(1, elapsed / telegraph.warnSeconds);
}

export function telegraphTimeLeft(telegraph, now) {
  if (!telegraph) return 0;
  return Math.max(0, telegraph.warnSeconds - (now - telegraph.bornAt));
}

export function telegraphHasLanded(telegraph, now) {
  return Boolean(telegraph) && !telegraph.resolved
    && telegraphProgress(telegraph, now) >= 1;
}

export function telegraphArcPoint(telegraph, t) {
  const clamped = Math.min(1, Math.max(0, t));
  const { origin, target } = telegraph;
  const lift = Math.sin(clamped * Math.PI) * TELEGRAPH_SPEC.arcHeight;
  return {
    x: origin.x + (target.x - origin.x) * clamped,
    y: origin.y + (target.y - origin.y) * clamped + lift,
    z: origin.z + (target.z - origin.z) * clamped,
  };
}

export function telegraphArcPoints(telegraph, segments = 18) {
  const points = [];
  const count = Math.max(2, Math.floor(segments));
  for (let i = 0; i <= count; i += 1) {
    points.push(telegraphArcPoint(telegraph, i / count));
  }
  return points;
}

export function telegraphRingRadius(telegraph, now) {
  const progress = telegraphProgress(telegraph, now);
  const { ringStartRadius, ringEndRadius } = TELEGRAPH_SPEC;
  return ringStartRadius + (ringEndRadius - ringStartRadius) * progress;
}

export function telegraphUrgencyColor(telegraph, now) {
  const left = telegraphTimeLeft(telegraph, now);
  if (left <= 0.45) return TELEGRAPH_SPEC.dangerColor;
  if (left <= 1.0) return TELEGRAPH_SPEC.warnColor;
  return TELEGRAPH_SPEC.safeColor;
}

export function predictThreatPoint(kart, projectileSpeed, warnSeconds = 1.5) {
  const heading = kart.heading || 0;
  const speed = Math.min(kart.speed || 0, projectileSpeed || kart.speed || 0);
  const lead = speed * warnSeconds * 0.82;
  return {
    x: (kart.x || 0) + Math.sin(heading) * lead,
    y: kart.y || 0,
    z: (kart.z || 0) + Math.cos(heading) * lead,
  };
}

export function kartInsideThreatRing(kart, telegraph, now, kartRadius = 0.9) {
  if (!kart || !telegraph) return false;
  const dx = (kart.x || 0) - telegraph.target.x;
  const dz = (kart.z || 0) - telegraph.target.z;
  const reach = telegraphRingRadius(telegraph, now) + kartRadius;
  return dx * dx + dz * dz <= reach * reach;
}

export function pruneLandedTelegraphs(telegraphs, now) {
  return telegraphs.filter((entry) => !telegraphHasLanded(entry, now));
}
