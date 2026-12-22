// Projectiles: pulse darts fly straight down the heading, ricochet discs
// bounce off the kerbs, anchor mines wait on the racing line. A clean hit
// spins the victim exactly once and topples the crate tower they carried.

export const PROJECTILE_SPEC = Object.freeze({
  dartSpeed: 46,
  discSpeed: 34,
  mineArmSeconds: 0.6,
  dartLifeSeconds: 3.2,
  discLifeSeconds: 6,
  discMaxBounces: 5,
  hitRadius: 1.15,
  mineRadius: 1.5,
});

let projectileSerial = 0;

export function launchPulseDart(owner, now = 0) {
  projectileSerial += 1;
  const heading = owner.heading || 0;
  return {
    id: `dart-${projectileSerial}`,
    kind: 'pulse-dart',
    ownerId: owner.id || 'kart',
    x: owner.x || 0,
    y: (owner.y || 0) + 0.8,
    z: owner.z || 0,
    vx: Math.sin(heading) * PROJECTILE_SPEC.dartSpeed,
    vz: Math.cos(heading) * PROJECTILE_SPEC.dartSpeed,
    heading,
    bornAt: now,
    lifeSeconds: PROJECTILE_SPEC.dartLifeSeconds,
    bouncesLeft: 0,
    armed: true,
  };
}

export function launchRicochetDisc(owner, now = 0, aimBias = 0) {
  projectileSerial += 1;
  const heading = (owner.heading || 0) + aimBias;
  return {
    id: `disc-${projectileSerial}`,
    kind: 'ricochet-disc',
    ownerId: owner.id || 'kart',
    x: owner.x || 0,
    y: (owner.y || 0) + 0.7,
    z: owner.z || 0,
    vx: Math.sin(heading) * PROJECTILE_SPEC.discSpeed,
    vz: Math.cos(heading) * PROJECTILE_SPEC.discSpeed,
    heading,
    bornAt: now,
    lifeSeconds: PROJECTILE_SPEC.discLifeSeconds,
    bouncesLeft: PROJECTILE_SPEC.discMaxBounces,
    armed: true,
  };
}

export function dropAnchorMine(owner, now = 0) {
  projectileSerial += 1;
  const heading = owner.heading || 0;
  return {
    id: `mine-${projectileSerial}`,
    kind: 'anchor-mine',
    ownerId: owner.id || 'kart',
    x: (owner.x || 0) - Math.sin(heading) * 2.2,
    y: owner.y || 0,
    z: (owner.z || 0) - Math.cos(heading) * 2.2,
    vx: 0,
    vz: 0,
    heading,
    bornAt: now,
    lifeSeconds: 20,
    bouncesLeft: 0,
    armed: false,
  };
}

export function stepProjectile(projectile, dt, now, kerbAt) {
  projectile.x += projectile.vx * dt;
  projectile.z += projectile.vz * dt;
  if (!projectile.armed && now - projectile.bornAt >= PROJECTILE_SPEC.mineArmSeconds) {
    projectile.armed = true;
  }
  if (projectile.bouncesLeft > 0 && typeof kerbAt === 'function') {
    const kerb = kerbAt(projectile.x, projectile.z);
    if (kerb && kerb.hit) {
      const dot = projectile.vx * kerb.normalX + projectile.vz * kerb.normalZ;
      projectile.vx -= 2 * dot * kerb.normalX;
      projectile.vz -= 2 * dot * kerb.normalZ;
      projectile.heading = Math.atan2(projectile.vx, projectile.vz);
      projectile.bouncesLeft -= 1;
      projectile.x += kerb.normalX * 0.4;
      projectile.z += kerb.normalZ * 0.4;
    }
  }
  return projectile;
}

export function projectileExpired(projectile, now) {
  return now - projectile.bornAt >= projectile.lifeSeconds
    || (projectile.kind === 'ricochet-disc' && projectile.bouncesLeft < 0);
}

export function projectileHitsKart(projectile, kart) {
  if (!projectile.armed || !kart) return false;
  if (kart.id && kart.id === projectile.ownerId
    && projectile.kind !== 'ricochet-disc') return false;
  const dx = (kart.x || 0) - projectile.x;
  const dz = (kart.z || 0) - projectile.z;
  const base = projectile.kind === 'anchor-mine'
    ? PROJECTILE_SPEC.mineRadius
    : PROJECTILE_SPEC.hitRadius;
  const reach = base + (kart.radius || 0.8);
  return dx * dx + dz * dz <= reach * reach;
}

export function stepProjectiles(projectiles, karts, dt, now, kerbAt) {
  const hits = [];
  const survivors = [];
  for (const projectile of projectiles) {
    stepProjectile(projectile, dt, now, kerbAt);
    let consumed = false;
    for (const kart of karts) {
      if (projectileHitsKart(projectile, kart)) {
        hits.push({ projectile, kart, at: now });
        consumed = true;
        break;
      }
    }
    if (!consumed && !projectileExpired(projectile, now)) {
      survivors.push(projectile);
    }
  }
  return { projectiles: survivors, hits };
}
