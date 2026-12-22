const flights = new Map<string, Promise<void>>();

/** Runs one job once at a time: while `run` is going for a key, another call gets its promise. */
export function singleFlight(key: string, run: () => Promise<void>): Promise<void> {
  const current = flights.get(key);
  if (current) return current;
  const flight = run().finally(() => flights.delete(key));
  flights.set(key, flight);
  return flight;
}
