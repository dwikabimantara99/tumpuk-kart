// Prism shield: one faceted bubble that eats exactly one hit, so a tall
// crate tower can survive a single dart if the driver planned ahead. The
// bubble fades as its timer runs out and flashes when it absorbs a blow.

export const SHIELD_SPEC = Object.freeze({
  durationSeconds: 9,
  absorbFlashSeconds: 0.45,
  radius: 1.7,
  color: '#7fe7ff',
  crackColor: '#ffffff',
  facets: 12,
});

export function createShield(now = 0, duration = SHIELD_SPEC.durationSeconds) {
  return {
    active: true,
    charges: 1,
    bornAt: now,
    expiresAt: now + duration,
    absorbedAt: -Infinity,
    broken: false,
  };
}

export function shieldIsUp(shield, now) {
  return Boolean(shield) && shield.active && !shield.broken
    && shield.charges > 0 && now < shield.expiresAt;
}

export function shieldTimeLeft(shield, now) {
  if (!shieldIsUp(shield, now)) return 0;
  return Math.max(0, shield.expiresAt - now);
}

export function shieldStrength(shield, now) {
  if (!shieldIsUp(shield, now)) return 0;
  const total = shield.expiresAt - shield.bornAt;
  if (total <= 0) return 0;
  return Math.min(1, shieldTimeLeft(shield, now) / total);
}

export function absorbHitWithShield(shield, now) {
  if (!shieldIsUp(shield, now)) {
    return { absorbed: false, shieldBroken: false, towerSaved: false };
  }
  shield.charges -= 1;
  shield.absorbedAt = now;
  const broken = shield.charges <= 0;
  if (broken) {
    shield.broken = true;
    shield.active = false;
  }
  return { absorbed: true, shieldBroken: broken, towerSaved: true };
}

export function shieldFlashIntensity(shield, now) {
  if (!shield) return 0;
  const sinceAbsorb = now - shield.absorbedAt;
  if (sinceAbsorb < 0 || sinceAbsorb > SHIELD_SPEC.absorbFlashSeconds) return 0;
  return 1 - sinceAbsorb / SHIELD_SPEC.absorbFlashSeconds;
}

export function shieldPulseScale(shield, now) {
  if (!shieldIsUp(shield, now)) return 0;
  const breathing = 1 + Math.sin(now * 3.4) * 0.045;
  const flash = 1 + shieldFlashIntensity(shield, now) * 0.22;
  return SHIELD_SPEC.radius * breathing * flash;
}

export function shieldOpacity(shield, now) {
  if (!shieldIsUp(shield, now)) return 0;
  const fade = 0.28 + shieldStrength(shield, now) * 0.3;
  return Math.min(0.85, fade + shieldFlashIntensity(shield, now) * 0.35);
}

export function refreshShield(shield, now) {
  if (shield && shield.active && now >= shield.expiresAt) {
    shield.active = false;
    shield.charges = 0;
    return true;
  }
  return false;
}

export function shieldHudText(shield, now) {
  if (!shieldIsUp(shield, now)) return '';
  return `◇ SHIELD ${shieldTimeLeft(shield, now).toFixed(0)}s`;
}
