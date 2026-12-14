/** utm_* parameters and fbclid are copied from the sales page onto a checkout URL. */
export function isForwardedParam(key: string): boolean {
  const name = key.toLowerCase();
  return name.startsWith("utm_") || name === "fbclid";
}

/**
 * Returns the checkout URL with attribution parameters from `search` appended.
 * `search` may include the leading "?".
 * Returns null when the checkout URL is blank or not an absolute http(s) URL,
 * so the buy button can stay disabled.
 */
export function withForwardedQuery(checkoutUrl: string, search: string): string | null {
  const trimmed = checkoutUrl.trim();
  if (!trimmed) return null;

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") return null;

  const raw = search.startsWith("?") ? search.slice(1) : search;
  if (!raw) return url.toString();

  const incoming = new URLSearchParams(raw);
  for (const [key, value] of incoming) {
    if (!value || !isForwardedParam(key)) continue;
    url.searchParams.set(key, value);
  }

  return url.toString();
}
