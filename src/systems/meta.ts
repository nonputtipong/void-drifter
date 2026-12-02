import { MAX_RANK, META_IDS, META_STATS, type MetaId, RANK_PRICES } from '../data/meta';

export type Ranks = Record<MetaId, number>;
/** Shop bonuses as fractions (0.1 = +10%), added to the run's own passive bonuses. */
export type MetaBonus = Record<MetaId, number>;

export const noRanks = (): Ranks => Object.fromEntries(META_IDS.map((id) => [id, 0])) as Ranks;
export const NO_BONUS: MetaBonus = noRanks();

export const metaBonus = (ranks: Ranks): MetaBonus =>
  Object.fromEntries(META_IDS.map((id) => [id, META_STATS[id].perRank * ranks[id]])) as MetaBonus;

/** Price of the next rank, or null when maxed. */
export const nextPrice = (rank: number) => (rank < MAX_RANK ? RANK_PRICES[rank] : null);

/** Buys one rank of `id` if affordable; returns the new coins and ranks, or null. */
export function buyRank(coins: number, ranks: Ranks, id: MetaId) {
  const price = nextPrice(ranks[id]);
  if (price === null || coins < price) return null;
  return { coins: coins - price, ranks: { ...ranks, [id]: ranks[id] + 1 } };
}
