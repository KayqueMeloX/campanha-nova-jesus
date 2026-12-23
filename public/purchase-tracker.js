/*
 * Shared Meta purchase tracker, loaded by every post-purchase page (React and static HTML).
 * One front sale = at most one fbq Purchase per order, on whichever page the buyer reaches first;
 * the eventID is the Mundpay order id, the same event_id the webhook sends to the Conversions API.
 * Upsell payments fire the custom event UpsellPurchase, never Purchase.
 * Keep UPSELL_VALUES equal to src/lib/checkout-links.ts (a test compares them).
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module && module.exports) { module.exports = api; return; }
  if (root) { root.FaithPurchase = api; api.run(root); }
})(typeof window !== "undefined" ? window : null, function () {
  "use strict";
  var STORE_KEY = "fs_purchase_events";
  var LEGACY_KEY = "fs_purchase_fired";
  var LEGACY_PREFIX = "faith_purchase_sent_";
  /** URL params that may carry the Mundpay order id; first match wins. */
  var ORDER_KEYS = ["order_id", "orderId", "transaction_id", "sale_id", "session_id", "tx", "id", "payment_id", "receipt_id"];
  var UPSELL_VALUES = { activation: 97, activationDiscount: 47, journey: 37, protection: 47, vip147: 147, vip197: 197, vip297: 297 };
  /** Pages a front buyer can land on first. */
  var FRONT_PAGES = ["thank-you", "obrigado", "order-complete", "faith-activation", "faith-app", "app", "membros", "entregavel"];
  /** Upsell pages, reached after paying the upsell named here. */
  var UPSELL_PAGE_KEY = { "faith-journey": "activation", "faith-protection": "journey" };
  var MEMBER_PAGES = ["faith-app", "app", "membros", "entregavel"];
  /** A second order id this soon after a front sale on the same device is an upsell of that sale. */
  var UPSELL_WINDOW_MS = 6 * 60 * 60 * 1000;

  function has(obj, key) { return Object.prototype.hasOwnProperty.call(obj, key); }

  function pageName(pathname) {
    var parts = String(pathname || "").replace(/\/index\.html$/, "").replace(/\.html$/, "").replace(/\/+$/, "").split("/");
    return parts[parts.length - 1] || "";
  }

  /** Dollars from a URL value; 1000 or more can only be cents for this catalog. */
  function usd(raw) {
    var n = Number(raw);
    if (raw === null || raw === "" || !isFinite(n) || n <= 0) return 0;
    return Math.round((n < 1000 ? n : n / 100) * 100) / 100;
  }

  function firstUsd(values) {
    for (var i = 0; i < values.length; i++) { var v = usd(values[i]); if (v > 0) return v; }
    return 0;
  }

  function emptyState() { return { first: 0, front: [], upsell: [] }; }

  var PENDING_KEY = "faith_kashpay_pending";
  var PENDING_TTL_MS = 6 * 60 * 60 * 1000;

  function readPending(storage, now) {
    try {
      var saved = JSON.parse(storage.getItem(PENDING_KEY) || "null");
      if (!saved || typeof saved.step !== "string" || !saved.t) return null;
      if (now - Number(saved.t) > PENDING_TTL_MS) return null;
      return { step: saved.step, t: Number(saved.t) };
    } catch (e) { return null; }
  }

  function clearPending(storage) {
    try { storage.removeItem(PENDING_KEY); } catch (e) { /* ignore */ }
  }

  function loadState(storage) {
    var state = emptyState();
    try {
      var saved = JSON.parse(storage.getItem(STORE_KEY) || "null");
      if (saved && typeof saved === "object") {
        state.first = Number(saved.first) || 0;
        if (Array.isArray(saved.front)) state.front = saved.front.filter(function (f) { return f && typeof f.id === "string"; });
        if (Array.isArray(saved.upsell)) state.upsell = saved.upsell.filter(function (u) { return typeof u === "string"; });
      }
    } catch (e) { /* unreadable: start clean */ }
    // Purchases recorded by the trackers this file replaces must not fire again.
    try {
      var legacy = JSON.parse(storage.getItem(LEGACY_KEY) || "[]");
      if (Array.isArray(legacy)) legacy.forEach(function (id) {
        if (typeof id === "string" && !state.front.some(function (f) { return f.id === id; })) state.front.unshift({ id: id, t: 0 });
      });
    } catch (e) { /* ignore */ }
    try {
      for (var i = 0; i < storage.length; i++) {
        var k = storage.key(i);
        if (k && k.indexOf(LEGACY_PREFIX) === 0 && !state.front.some(function (f) { return f.id === k; })) state.front.unshift({ id: k, t: 0 });
      }
    } catch (e) { /* ignore */ }
    return state;
  }

  function saveState(storage, state) {
    try {
      storage.setItem(STORE_KEY, JSON.stringify({ first: state.first, front: state.front.slice(-20), upsell: state.upsell.slice(-40) }));
      return true;
    } catch (e) { return false; }
  }

  /**
   * Pure decision: what, if anything, this page load should send to Meta.
   * input: { pathname, search, state, now, fallbackSeed }
   * returns null, or { name: "Purchase" | "UpsellPurchase", eventId, value, upsell?, state }
   */
  function decide(input) {
    var page = pageName(input.pathname);
    var isUpsellPage = has(UPSELL_PAGE_KEY, page);
    var isFrontPage = FRONT_PAGES.indexOf(page) !== -1;
    if (!isUpsellPage && !isFrontPage) return null;

    var p = new URLSearchParams(input.search || "");
    // Links we send in delivery emails and on confirmation pages are visits, not purchases.
    var pending = readPending(input.storage, input.now);
    // Links we send in delivery emails and on confirmation pages are visits, not purchases.
    // A KashPay Holy Seals return uses the same delivery=1 flag, so a fresh pending step still counts.
    if (p.get("delivery") === "1" && !(pending && pending.step === "protection" && page === "faith-app")) return null;
    // Whop appends status after an off-site step. A decline or cancel is not a sale.
    var outcome = String(p.get("status") || "").trim().toLowerCase();
    if (outcome === "failed" || outcome === "canceled") return null;

    var orderId = "";
    for (var i = 0; i < ORDER_KEYS.length && !orderId; i++) orderId = String(p.get(ORDER_KEYS[i]) || "").trim().slice(0, 100);
    var paid = p.get("paid") === "true";
    var upsellPaid = p.get("upsell_paid") === "true";
    var key = "";
    ["plan", "amt", "upsell"].forEach(function (name) { var v = p.get(name) || ""; if (!key && has(UPSELL_VALUES, v)) key = v; });

    var state = { first: input.state.first || input.now, front: input.state.front.slice(), upsell: input.state.upsell.slice() };
    var frontFired = function (id) { return state.front.some(function (f) { return f.id === id; }); };
    var last = state.front[state.front.length - 1];
    var followsFrontSale = !!orderId && !!last && last.t > 0 && last.id !== orderId && !frontFired(orderId) && input.now - last.t < UPSELL_WINDOW_MS;
    var urlAmount = firstUsd([p.get("value"), p.get("amount"), p.get("total")]);

    if (key || upsellPaid || (isUpsellPage && orderId) || followsFrontSale) {
      if (!orderId && !paid && !upsellPaid) return null;
      if (!key) key = UPSELL_PAGE_KEY[page] || (MEMBER_PAGES.indexOf(page) !== -1 ? "protection" : "upsell");
      // The $47 downsell of the activation plan returns to the same page as the $97 plan.
      if (key === "activation" && urlAmount === UPSELL_VALUES.activationDiscount) key = "activationDiscount";
      var upsellValue = urlAmount || UPSELL_VALUES[key] || 0;
      var upsellId = orderId || ("upsell-" + key + "-" + state.first);
      var mark = key + ":" + upsellId;
      if (state.upsell.indexOf(mark) !== -1 || state.upsell.indexOf(upsellId) !== -1) return null;
      state.upsell.push(mark);
      return { name: "UpsellPurchase", eventId: upsellId, value: upsellValue, upsell: key, state: state };
    }

    if (pending && pending.step !== "front") {
      var pendingPage = pending.step === "activation" || pending.step === "activationDiscount"
        ? "faith-journey"
        : pending.step === "journey"
          ? "faith-protection"
          : pending.step === "protection"
            ? "faith-app"
            : "";
      if (page === pendingPage) {
        var pendingValue = pending.step === "activationDiscount" ? 47 : (UPSELL_VALUES[pending.step] || 0);
        var pendingId = "kashpay-" + pending.step + "-" + pending.t;
        var pendingMark = pending.step + ":" + pendingId;
        if (state.upsell.indexOf(pendingMark) !== -1) return null;
        state.upsell.push(pendingMark);
        clearPending(input.storage);
        return { name: "UpsellPurchase", eventId: pendingId, value: pendingValue, upsell: pending.step, state: state };
      }
    }

    if (isUpsellPage) return null;
    if (!paid && !orderId && !(pending && pending.step === "front" && page === "faith-activation")) return null;
    // The real order amount when the URL has it; the chosen kit only as a fallback.
    var value = urlAmount || firstUsd([p.get("amt"), p.get("seed"), input.fallbackSeed]);
    if (!value) return null;
    var eventId;
    if (pending && pending.step === "front" && page === "faith-activation") clearPending(input.storage);
    if (orderId) {
      if (frontFired(orderId)) return null;
      eventId = orderId;
    } else {
      // No order id: once per browser, with an id that never changes between pages or refreshes.
      if (state.front.length > 0) return null;
      eventId = "front-" + value + "-" + state.first;
    }
    state.front.push({ id: eventId, t: input.now });
    return { name: "Purchase", eventId: eventId, value: value, state: state };
  }

  function send(fbq, d) {
    if (d.name === "Purchase") {
      fbq("track", "Purchase", { value: d.value, currency: "USD", content_type: "product" }, { eventID: d.eventId });
    } else {
      fbq("trackCustom", "UpsellPurchase", { value: d.value, currency: "USD", upsell: d.upsell }, { eventID: d.eventId });
    }
  }

  /** Decides from fresh storage and sends at most once; returns the decision or null. */
  function fire(win, now) {
    var storage = win.localStorage;
    var seed = null;
    try { seed = storage.getItem("faith_selected_seed"); } catch (e) { seed = null; }
    var d = decide({ pathname: win.location.pathname, search: win.location.search, state: loadState(storage), now: now, fallbackSeed: seed, storage: storage });
    if (!d) return null;
    // Record before sending: a page and the frame inside it share this storage, so only one of them sends.
    if (!saveState(storage, d.state)) return null;
    send(win.fbq, d);
    return d;
  }

  function run(win) {
    var tries = 0;
    var attempt = function () {
      try {
        if (typeof win.fbq !== "function") { if (++tries < 60) win.setTimeout(attempt, 300); return; }
        fire(win, Date.now());
      } catch (e) { /* storage or pixel blocked */ }
    };
    attempt();
  }

  return { decide: decide, fire: fire, run: run, loadState: loadState, pageName: pageName, UPSELL_VALUES: UPSELL_VALUES, ORDER_KEYS: ORDER_KEYS };
});
