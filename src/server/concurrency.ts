/**
 * Führt asynchrone Aufgaben mit begrenzter Parallelität aus.
 * Die Ergebnisse stehen in derselben Reihenfolge wie die Aufgaben.
 */
export async function mapWithConcurrency<T>(
  tasks: readonly (() => Promise<T>)[],
  limit: number,
): Promise<T[]> {
  if (limit < 1) throw new RangeError("limit muss >= 1 sein");
  const results = new Array<T>(tasks.length);
  let next = 0;

  async function worker(): Promise<void> {
    while (next < tasks.length) {
      const index = next++;
      results[index] = await tasks[index]!();
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, worker));
  return results;
}
