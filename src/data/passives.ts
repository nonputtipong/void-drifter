/** Passive items. `perLevel` is the bonus each level adds (0.1 = +10%). */
export const PASSIVES = {
  powerCore: { name: 'Power Core', perLevel: 0.1, text: 'damage' },
  thrusters: { name: 'Thrusters', perLevel: 0.08, text: 'move speed' },
  overclock: { name: 'Overclock', perLevel: 0.08, text: 'weapon cooldown' },
  tractorField: { name: 'Tractor Field', perLevel: 0.3, text: 'pickup radius' },
} as const;

export type PassiveId = keyof typeof PASSIVES;
