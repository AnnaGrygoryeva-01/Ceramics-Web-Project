// Counts attempts per key (e.g. a visitor's IP address) in a sliding window, in
// memory. Resets when the server restarts, which is fine for slowing down spam:
// it isn't a security boundary.
export function createRateLimit({ max, windowMs }: { max: number; windowMs: number }) {
  const attempts = new Map<string, number[]>();

  return {
    // Records an attempt, and says whether it's within the limit
    allow(key: string, now = Date.now()) {
      const recent = (attempts.get(key) ?? []).filter((t) => now - t < windowMs);
      const allowed = recent.length < max;
      if (allowed) recent.push(now);
      attempts.set(key, recent);
      // Drop keys with nothing recent, so the map can't grow forever
      if (attempts.size > 10_000) {
        for (const [k, times] of attempts) if (times.every((t) => now - t >= windowMs)) attempts.delete(k);
      }
      return allowed;
    },
  };
}
