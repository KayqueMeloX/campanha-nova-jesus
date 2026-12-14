/** Campaign params copied from the sales page onto a checkout URL. */
function isTrackingParam(key: string): boolean {
  const name = key.toLowerCase();
  return name === "fbclid" || name.startsWith("utm_");
}

/**
 * Append utm_* and fbclid from the current page onto a checkout URL.
 * An empty or invalid checkout URL returns an empty string so the button stays disabled.
 */
export function withTrackingQuery(checkoutUrl: string, search: string): string {
  const base = checkoutUrl.trim();
  if (!base) return "";

  let url: URL;
  try {
    url = new URL(base);
  } catch {
    return "";
  }

  const raw = search.startsWith("?") ? search.slice(1) : search;
  if (!raw) return url.toString();

  const incoming = new URLSearchParams(raw);
  for (const [key, value] of incoming) {
    if (!value || !isTrackingParam(key)) continue;
    url.searchParams.set(key, value);
  }
  return url.toString();
}
