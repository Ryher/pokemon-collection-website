/** Top movers of the week from price_trends(7) (pure). */
export function movers(
  trends: { item_id: string; change_pct: string | number | null }[],
  names: Map<string, string>,
  n = 3,
) {
  const list = trends
    .filter((t) => t.change_pct !== null && names.has(t.item_id))
    .map((t) => ({ name: names.get(t.item_id)!, changePct: Number(t.change_pct) }));
  return {
    winners: list
      .filter((m) => m.changePct > 0)
      .sort((a, b) => b.changePct - a.changePct)
      .slice(0, n),
    losers: list
      .filter((m) => m.changePct < 0)
      .sort((a, b) => a.changePct - b.changePct)
      .slice(0, n),
  };
}
