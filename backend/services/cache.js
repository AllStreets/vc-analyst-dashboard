// In-memory cache with a time limit per entry and a cap on the number of entries.
// When full, the least recently used entry is evicted.
const createCache = ({ ttlMs, maxEntries, now = () => Date.now() }) => {
  const entries = new Map();

  return {
    get(key) {
      const entry = entries.get(key);
      if (!entry) return undefined;
      entries.delete(key);
      if (now() >= entry.expiresAt) return undefined;
      // Re-insert so this key counts as recently used; its expiry is unchanged
      entries.set(key, entry);
      return entry.value;
    },
    set(key, value) {
      entries.delete(key);
      entries.set(key, { value, expiresAt: now() + ttlMs });
      while (entries.size > maxEntries) {
        entries.delete(entries.keys().next().value);
      }
    },
    get size() {
      return entries.size;
    },
  };
};

module.exports = { createCache };
