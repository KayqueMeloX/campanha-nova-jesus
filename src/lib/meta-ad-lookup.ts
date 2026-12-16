/**
 * Completes ad attribution when a sale arrives with only the ad name.
 *
 * UTMify matches a sale to a Meta ad through "<name>|<id>" in utm_content (and the same
 * shape for campaign and ad set). When the id is lost on the way to the checkout, the sale
 * lands under "invalid UTMs". Here the id is recovered from the ad account by name.
 * Every failure returns the tracking untouched: a sale is never blocked by this lookup.
 */
import { cleanUtm } from "./utmify-order";

const DEFAULT_AD_ACCOUNT = "act_1014177811383552";
const GATEWAY = "https://connector-gateway.lovable.dev/meta_ads/v26.0";
const LOOKUP_TIMEOUT_MS = 4000;
/** A Meta object id at the end of a UTM value: "name|120253027267710551". */
const TRAILING_ID = /\|(\d{8,})$/;
/** Shortest truncated name accepted as a prefix match, so short fragments never match by accident. */
const MIN_PREFIX_LENGTH = 10;

export type AdTracking = Record<string, string>;

export interface MetaAdRef {
  id: string;
  name: string;
  active: boolean;
  campaign: { id: string; name: string } | null;
  adset: { id: string; name: string } | null;
}

interface UtmPart { name: string; id: string | null }

function splitUtm(value: string | null): UtmPart | null {
  if (!value) return null;
  const match = TRAILING_ID.exec(value);
  if (match?.[1]) return { name: value.slice(0, match.index).trim(), id: match[1] };
  return { name: value.replace(/\|+$/, "").trim(), id: null };
}

/** Compares names regardless of accents, case, symbols (€, parentheses) or URL-encoding leftovers. */
export function normaliseAdName(value: string): string {
  let text = value;
  try { if (/%[0-9a-f]{2}/i.test(text)) text = decodeURIComponent(text); } catch { /* keep the raw text */ }
  return text.replace(/\+/g, " ").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function sameName(candidate: string, wanted: string): boolean {
  return normaliseAdName(candidate) === wanted;
}

/** True when utm_content cannot be matched by UTMify as it is and the sale looks like a Meta ad click. */
export function needsAdLookup(tracking: AdTracking): boolean {
  const source = cleanUtm("utm_source", tracking["utm_source"]);
  if (source && !/^(fb|facebook|ig|instagram|meta|an)\b/i.test(source)) return false;
  const content = splitUtm(cleanUtm("utm_content", tracking["utm_content"]));
  if (content?.id) return false;
  const campaign = splitUtm(cleanUtm("utm_campaign", tracking["utm_campaign"]));
  const adset = splitUtm(cleanUtm("utm_medium", tracking["utm_medium"]));
  return Boolean(content?.name || campaign?.name || adset?.name);
}

/** Narrows by a campaign or ad set clue, ignoring the clue when it matches nothing (it may be damaged too). */
function narrow(ads: MetaAdRef[], part: UtmPart | null, pick: (ad: MetaAdRef) => { id: string; name: string } | null): { ads: MetaAdRef[]; used: boolean } {
  if (!part || (!part.id && !part.name)) return { ads, used: false };
  const wanted = normaliseAdName(part.name);
  const kept = ads.filter((ad) => {
    const ref = pick(ad);
    if (!ref) return false;
    return part.id ? ref.id === part.id : sameName(ref.name, wanted);
  });
  return kept.length ? { ads: kept, used: true } : { ads, used: false };
}

/**
 * Finds the single ad a sale belongs to. Returns null when nothing matches or when more than
 * one ad still fits: a wrong attribution is worse than a missing one.
 */
export function findAdForTracking(tracking: AdTracking, ads: MetaAdRef[]): MetaAdRef | null {
  const content = splitUtm(cleanUtm("utm_content", tracking["utm_content"]));
  const campaign = splitUtm(cleanUtm("utm_campaign", tracking["utm_campaign"]));
  const adset = splitUtm(cleanUtm("utm_medium", tracking["utm_medium"]));

  let candidates = ads;
  let anchored = false;
  if (content?.name) {
    const wanted = normaliseAdName(content.name);
    if (!wanted) return null;
    let byName = ads.filter((ad) => sameName(ad.name, wanted));
    // A name cut short on the way still identifies the ad when only one ad starts with it.
    if (byName.length === 0 && wanted.length >= MIN_PREFIX_LENGTH) {
      byName = ads.filter((ad) => normaliseAdName(ad.name).startsWith(wanted));
    }
    if (byName.length === 0) return null;
    candidates = byName;
    anchored = true;
  }
  const byCampaign = narrow(candidates, campaign, (ad) => ad.campaign);
  const byAdset = narrow(byCampaign.ads, adset, (ad) => ad.adset);
  candidates = byAdset.ads;
  // Without an ad name, the ad set must identify the ad on its own (one ad per ad set).
  if (!anchored && !byAdset.used) return null;

  if (candidates.length === 1) return candidates[0] ?? null;
  const running = candidates.filter((ad) => ad.active);
  return running.length === 1 ? (running[0] ?? null) : null;
}

/** Returns the tracking with "<name>|<id>" filled in for the ad, and for campaign and ad set when they lack an id. */
export function completeAdTracking(tracking: AdTracking, ads: MetaAdRef[]): AdTracking {
  if (!needsAdLookup(tracking)) return tracking;
  const ad = findAdForTracking(tracking, ads);
  if (!ad) return tracking;
  const out: AdTracking = { ...tracking, utm_content: `${ad.name}|${ad.id}` };
  const campaign = splitUtm(cleanUtm("utm_campaign", tracking["utm_campaign"]));
  const adset = splitUtm(cleanUtm("utm_medium", tracking["utm_medium"]));
  if (ad.campaign && !campaign?.id) out["utm_campaign"] = `${ad.campaign.name}|${ad.campaign.id}`;
  if (ad.adset && !adset?.id) out["utm_medium"] = `${ad.adset.name}|${ad.adset.id}`;
  if (!cleanUtm("utm_source", tracking["utm_source"])) out["utm_source"] = "FB";
  return out;
}

function toRef(value: unknown): { id: string; name: string } | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const id = record["id"];
  const name = record["name"];
  return typeof id === "string" && typeof name === "string" ? { id, name } : null;
}

/** Credentials of the managed Meta connection; calls go through Lovable's gateway, never straight to Meta. */
export interface MetaGatewayAuth { lovableKey: string; connectionKey: string }

/** Reads every ad of the account with its campaign and ad set. Throws on a failed request. */
export async function fetchAccountAds(auth: MetaGatewayAuth, accountId: string, fetchImpl: typeof fetch = fetch): Promise<MetaAdRef[]> {
  const ads: MetaAdRef[] = [];
  let after: string | null = null;
  // Three pages cover 1500 ads; the lookup must stay short so the sale is not delayed.
  for (let page = 0; page < 3; page += 1) {
    const query = new URLSearchParams({ fields: "id,name,effective_status,campaign{id,name},adset{id,name}", limit: "500" });
    if (after) query.set("after", after);
    const res: Response = await fetchImpl(`${GATEWAY}/${accountId}/ads?${query.toString()}`, {
      headers: { Authorization: `Bearer ${auth.lovableKey}`, "X-Connection-Api-Key": auth.connectionKey },
      signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`Meta ads lookup failed [${res.status}]`);
    const body = (await res.json()) as { data?: unknown; paging?: { next?: unknown; cursors?: { after?: unknown } } };
    for (const row of Array.isArray(body.data) ? body.data : []) {
      const ref = toRef(row);
      if (!ref) continue;
      const record = row as Record<string, unknown>;
      ads.push({ ...ref, active: record["effective_status"] === "ACTIVE", campaign: toRef(record["campaign"]), adset: toRef(record["adset"]) });
    }
    const cursor = body.paging?.cursors?.after;
    if (!body.paging?.next || typeof cursor !== "string") break;
    after = cursor;
  }
  return ads;
}

/**
 * Server-side entry point: completes the tracking from the live ad account.
 * Credentials are read here, during the request, and never leave the server.
 */
export async function resolveAdTracking(tracking: AdTracking, fetchImpl: typeof fetch = fetch): Promise<AdTracking> {
  if (!needsAdLookup(tracking)) return tracking;
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const connectionKey = process.env["META_ADS_API_KEY"];
  if (!lovableKey || !connectionKey) {
    console.error("[attribution] Meta connection is not configured; sale sent without the ad id");
    return tracking;
  }
  try {
    const accountId = process.env["META_AD_ACCOUNT_ID"] || DEFAULT_AD_ACCOUNT;
    const completed = completeAdTracking(tracking, await fetchAccountAds({ lovableKey, connectionKey }, accountId, fetchImpl));
    if (completed === tracking) console.error("[attribution] no single ad matches a sale that arrived without the ad id");
    return completed;
  } catch (e) {
    // Fail open: the sale still goes out with the tracking it arrived with.
    console.error("[attribution] ad lookup error", e instanceof Error ? e.message : "unknown");
    return tracking;
  }
}
