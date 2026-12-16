/**
 * Share one in-flight Promise per key so React Strict Mode remounts
 * (and overlapping callers) do not hit the network twice.
 */
const inflight = new Map<string, Promise<unknown>>();

export function sharedInflightRequest<T>(key: string, run: () => Promise<T>): Promise<T> {
  const existing = inflight.get(key);
  if (existing) return existing as Promise<T>;

  const promise = run().finally(() => {
    if (inflight.get(key) === promise) {
      inflight.delete(key);
    }
  });

  inflight.set(key, promise);
  return promise;
}
