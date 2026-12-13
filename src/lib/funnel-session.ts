const QUERY_KEY = "ttt_query";
const PROFILE_KEY = "ttt_profile";

export interface FunnelProfile {
  name: string;
  balance: number;
  unlocked: string[];
}

/** Merge a query string (with or without the leading "?") onto a URL. Later keys win. */
export function mergeQuery(url: string, query: string): string {
  const raw = query.startsWith("?") ? query.slice(1) : query;
  if (!raw) return url;

  const hashIndex = url.indexOf("#");
  const hash = hashIndex >= 0 ? url.slice(hashIndex) : "";
  const withoutHash = hashIndex >= 0 ? url.slice(0, hashIndex) : url;
  const qIndex = withoutHash.indexOf("?");
  const base = qIndex >= 0 ? withoutHash.slice(0, qIndex) : withoutHash;
  const existing = qIndex >= 0 ? withoutHash.slice(qIndex + 1) : "";
  const merged = new URLSearchParams(existing);
  new URLSearchParams(raw).forEach((value, key) => {
    merged.set(key, value);
  });
  const serialized = merged.toString();
  return serialized ? `${base}?${serialized}${hash}` : `${base}${hash}`;
}

export function captureIncomingQuery(): void {
  if (typeof window === "undefined") return;
  const params = new URLSearchParams(window.location.search);
  if ([...params.keys()].length === 0) return;
  sessionStorage.setItem(QUERY_KEY, params.toString());
}

export function readStoredQuery(): string {
  if (typeof window === "undefined") return "";
  return sessionStorage.getItem(QUERY_KEY) ?? "";
}

export function appendStoredQuery(url: string): string {
  return mergeQuery(url, readStoredQuery());
}

export function saveProfile(profile: FunnelProfile): void {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

export function readProfile(): FunnelProfile | null {
  if (typeof window === "undefined") return null;
  const raw = sessionStorage.getItem(PROFILE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<FunnelProfile>;
    if (typeof parsed.name !== "string" || typeof parsed.balance !== "number") return null;
    const unlocked = Array.isArray(parsed.unlocked)
      ? parsed.unlocked.filter((id): id is string => typeof id === "string")
      : [];
    return { name: parsed.name, balance: parsed.balance, unlocked };
  } catch {
    return null;
  }
}
