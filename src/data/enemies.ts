import { TEX } from '../art/textures';

/** Drifter: the slow basic enemy. More types join with the wave timeline in M4. */
export const DRIFTER = {
  texture: TEX.drifter,
  hp: 20,
  speed: 60, // px per second, well under the player's 200 so it can be outrun
  contactDamage: 10,
  radius: 11, // hitbox
} as const;
