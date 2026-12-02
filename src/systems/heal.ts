/** Each medkit restores this share of max HP, so Hull Plating makes meds heal more too. */
export const MED_HEAL_FRACTION = 0.25;
/** Medkits left on the ground at once; more drops than this are skipped (they're a bonus, not owed). */
export const MED_MAX_ON_GROUND = 12;
/** XP gems on the ground at once; past this, new gems merge into the nearest one. */
export const GEM_MAX_ON_GROUND = 400;

/** HP after picking up `count` medkits, never above max. */
export const healedHp = (hp: number, maxHp: number, count = 1) =>
  Math.min(maxHp, hp + count * Math.round(maxHp * MED_HEAL_FRACTION));
