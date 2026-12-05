// Bump the namespace so old API responses are ignored.
const CACHE_PREFIX = "tahoor.stats.v3.";
const CACHE_TTL = 5 * 60 * 1000;
// Build a namespaced cache key.
function cacheKey(name) {
  return CACHE_PREFIX + name;
}
// Read cached JSON if it is still fresh.
function readCache(name) {
  try {
    const raw = sessionStorage.getItem(cacheKey(name));

    if (!raw) {
      return null;
    }

    const cached = JSON.parse(raw);

    if (!cached || !cached.timestamp) {
      return null;
    }

    if (Date.now() - cached.timestamp > CACHE_TTL) {
      sessionStorage.removeItem(cacheKey(name));

      return null;
    }

    return cached.data;
  } catch {
    return null;
  }
}
// Write JSON into the session cache.
function writeCache(name, data) {
  try {
    sessionStorage.setItem(
      cacheKey(name),
      JSON.stringify({
        timestamp: Date.now(),
        data,
      }),
    );
  } catch {
    // Ignore storage failures.
  }
}
// Fetch JSON with timeout and optional caching.
async function fetchJson(url, options = {}) {
  const { timeout = 12000, headers = {}, cacheName = null } = options;

  if (cacheName) {
    const cached = readCache(cacheName);

    if (cached !== null) {
      return {
        data: cached,
        cached: true,
      };
    }
  }

  const controller = new AbortController();

  const timer = setTimeout(() => {
    controller.abort();
  }, timeout);

  try {
    const response = await fetch(url, {
      method: "GET",

      headers: {
        Accept: "application/json",
        ...headers,
      },

      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} ${response.statusText}`);
    }

    const data = await response.json();

    if (cacheName) {
      writeCache(cacheName, data);
    }

    return {
      data,
      cached: false,
    };
  } finally {
    clearTimeout(timer);
  }
}

export { fetchJson, CACHE_PREFIX };
