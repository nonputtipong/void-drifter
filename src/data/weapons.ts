export type WeaponId = 'plasmaBolt' | 'arcSlash' | 'orbitDrones' | 'novaPulse';

/** Card text: `blurb` on the NEW card, `verb` for "<verb> 25% faster" on cooldown upgrades. */
export const WEAPONS: Record<WeaponId, { name: string; blurb: string; verb: string }> = {
  plasmaBolt: { name: 'Plasma Bolt', blurb: 'Fires at the nearest enemy', verb: 'fires' },
  arcSlash: { name: 'Arc Slash', blurb: 'A blade arc where you last moved', verb: 'swings' },
  orbitDrones: { name: 'Orbit Drones', blurb: 'Blades circle you and cut through enemies', verb: 'spins' },
  novaPulse: { name: 'Nova Pulse', blurb: 'A shockwave bursts out around you', verb: 'pulses' },
};

// Each weapon: fixed stats, then stats per level (index 0 = level 1). Card text is derived from the
// differences between levels, so a new field needs a line in STAT_TEXT (systems/upgrades.ts).

/** Plasma Bolt: fires at the nearest enemy in range. */
export const PLASMA_BOLT = {
  speed: 480,
  rangePx: 460, // roughly on-screen, so it never fires at things you can't see
  lifetimeMs: 1200,
  spreadRad: 0.16, // angle between bolts when it fires more than one
} as const;
export type BoltLevel = { damage: number; cooldownMs: number; projectiles: number };
export const PLASMA_BOLT_LEVELS: readonly BoltLevel[] = [
  { damage: 10, cooldownMs: 800, projectiles: 1 }, // drifters take 2 hits
  { damage: 15, cooldownMs: 800, projectiles: 1 },
  { damage: 15, cooldownMs: 800, projectiles: 2 },
  { damage: 15, cooldownMs: 600, projectiles: 2 },
  { damage: 20, cooldownMs: 600, projectiles: 3 },
];

/** Arc Slash: a wide blade arc in the last move direction; hits everything inside it once. */
export const ARC_SLASH = {
  arcRad: (140 * Math.PI) / 180,
  swingMs: 180,
} as const;
export type SlashLevel = { damage: number; cooldownMs: number; radius: number; backSlash: number };
export const ARC_SLASH_LEVELS: readonly SlashLevel[] = [
  { damage: 14, cooldownMs: 1300, radius: 95, backSlash: 0 },
  { damage: 20, cooldownMs: 1300, radius: 95, backSlash: 0 },
  { damage: 20, cooldownMs: 1300, radius: 120, backSlash: 0 },
  { damage: 20, cooldownMs: 1300, radius: 120, backSlash: 1 },
  { damage: 28, cooldownMs: 1000, radius: 120, backSlash: 1 },
];

/** Orbit Drones: always-on blades circling the player; each enemy can be cut once per interval. */
export const ORBIT_DRONES = {
  hitIntervalMs: 450,
  hitRadius: 12,
} as const;
export type DroneLevel = { damage: number; count: number; radius: number; spinRadPerSec: number };
export const ORBIT_DRONES_LEVELS: readonly DroneLevel[] = [
  { damage: 8, count: 2, radius: 70, spinRadPerSec: 3.2 },
  { damage: 8, count: 3, radius: 70, spinRadPerSec: 3.2 },
  { damage: 12, count: 3, radius: 86, spinRadPerSec: 3.2 },
  { damage: 12, count: 4, radius: 86, spinRadPerSec: 3.2 },
  { damage: 16, count: 4, radius: 86, spinRadPerSec: 4.2 },
];

/** Nova Pulse: an expanding shockwave around the player; hits each enemy once as the ring passes. */
export const NOVA_PULSE = {
  expandMs: 340,
} as const;
export type NovaLevel = { damage: number; cooldownMs: number; radius: number };
export const NOVA_PULSE_LEVELS: readonly NovaLevel[] = [
  { damage: 12, cooldownMs: 3000, radius: 130 },
  { damage: 12, cooldownMs: 3000, radius: 160 },
  { damage: 18, cooldownMs: 3000, radius: 160 },
  { damage: 18, cooldownMs: 2300, radius: 160 },
  { damage: 26, cooldownMs: 2300, radius: 200 },
];
