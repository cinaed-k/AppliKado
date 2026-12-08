/** @template T
 * @typedef {{kind: "live", row: T} | {kind: "unavailable"} | {kind: "seeded", error: unknown} | {kind: "failed", error: unknown}} OpportunityHydrationResult<T>
 */

/**
 * Hydrate one public opportunity without discarding its generated page while
 * the live request is pending or if that request fails.
 *
 * @template {{id: string}} T
 * @param {{id: string, hasSeededContent: boolean, load: () => Promise<T[]>, apply: (result: OpportunityHydrationResult<T>) => void}} options
 * @returns {Promise<OpportunityHydrationResult<T>>}
 */
export async function hydrateOpportunityContent({
  id,
  hasSeededContent,
  load,
  apply,
}) {
  let rows;
  try {
    rows = await load();
  } catch (error) {
    if (hasSeededContent) return { kind: "seeded", error };
    /** @type {OpportunityHydrationResult<T>} */
    const result = { kind: "failed", error };
    apply(result);
    return result;
  }

  const row = rows.find((candidate) => candidate.id === id);
  /** @type {OpportunityHydrationResult<T>} */
  const result = row ? { kind: "live", row } : { kind: "unavailable" };
  apply(result);
  return result;
}
