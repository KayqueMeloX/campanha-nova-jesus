/**
 * Buyer-app home CTA for the private VIP Blessing Sanctuary.
 * The compiled members app hydrates a login shell, then client-renders home.
 * React owns that tree, so the button lives in a body-level host React cannot wipe.
 */
(function () {
  "use strict";
  var HOST_ID = "mfs-vip-blessing-host";
  var BUTTON_ID = "mfs-vip-blessing-cta";
  var STYLE_ID = "mfs-vip-blessing-cta-style";
  var HOME_MARKERS = ["Today's Living Word", "Draw Today's Archangel Word"];
  var hideTimer = 0;
  var syncing = false;

  function goVip(event) {
    if (event) event.preventDefault();
    var search = "";
    try { search = window.location.search || ""; } catch (e) {}
    var url = "/vip-blessing" + search;
    try {
      if (window.top && window.top !== window) {
        window.top.location.href = url;
        return;
      }
    } catch (e) {}
    window.location.href = url;
  }

  function pageText() {
    return (document.body && (document.body.innerText || document.body.textContent)) || "";
  }

  function homeVisible() {
    var text = pageText();
    for (var i = 0; i < HOME_MARKERS.length; i++) {
      if (text.indexOf(HOME_MARKERS[i]) !== -1) return true;
    }
    return false;
  }

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = [
      "@keyframes mfsVipPulse {",
      "  0%, 100% { box-shadow: 0 0 0 0 rgba(240,208,128,0.55), 0 10px 28px rgba(201,168,76,0.45); }",
      "  50% { box-shadow: 0 0 0 12px rgba(240,208,128,0), 0 14px 36px rgba(240,208,128,0.7); }",
      "}",
      "#" + HOST_ID + " {",
      "  display: none; position: sticky; top: 0; z-index: 1200;",
      "  padding: 10px 16px 8px; background: rgba(10,10,10,0.96);",
      "}",
      "#" + HOST_ID + "[data-visible='1'] { display: block; }",
      "#" + BUTTON_ID + " {",
      "  display: block; width: 100%; max-width: 508px; margin: 0 auto;",
      "  padding: 18px 18px 16px; border: 2px solid #f0d080; border-radius: 18px; cursor: pointer;",
      "  background: linear-gradient(135deg, #f0d080 0%, #c9a84c 48%, #f6e2a2 100%);",
      "  color: #1a1200; text-align: center; font-family: 'Playfair Display', Georgia, serif;",
      "  animation: mfsVipPulse 1.8s ease-in-out infinite;",
      "}",
      "#" + BUTTON_ID + " .mfs-vip-title { display: block; font-size: 20px; font-weight: 700; line-height: 1.25; }",
      "#" + BUTTON_ID + " .mfs-vip-sub { display: block; margin-top: 6px; font-family: Manrope, sans-serif; font-size: 13px; font-weight: 600; color: #3b2a08; }",
    ].join("\n");
    (document.head || document.documentElement).appendChild(style);
  }

  function ensureHost() {
    var host = document.getElementById(HOST_ID);
    if (host && host.parentElement === document.body) return host;
    if (host) host.remove();
    host = document.createElement("div");
    host.id = HOST_ID;
    var btn = document.createElement("button");
    btn.id = BUTTON_ID;
    btn.type = "button";
    btn.setAttribute("aria-label", "Unlock Your Private VIP Blessing");
    btn.innerHTML = '<span class="mfs-vip-title">👑 Unlock Your Private VIP Blessing</span><span class="mfs-vip-sub">Watch the 2-Minute Sanctuary Message →</span>';
    btn.addEventListener("click", goVip);
    host.appendChild(btn);
    document.body.insertBefore(host, document.body.firstChild);
    return host;
  }

  function setVisible(host, visible) {
    if (visible) host.setAttribute("data-visible", "1");
    else host.removeAttribute("data-visible");
  }

  function sync() {
    if (syncing || typeof document === "undefined" || !document.body) return;
    syncing = true;
    try {
      ensureStyles();
      var host = ensureHost();
      if (homeVisible()) {
        if (hideTimer) { clearTimeout(hideTimer); hideTimer = 0; }
        setVisible(host, true);
      } else if (host.getAttribute("data-visible") === "1" && !hideTimer) {
        // Keep the button through the compiled app's hydration swap, then hide on other tabs.
        hideTimer = setTimeout(function () {
          hideTimer = 0;
          if (!homeVisible()) setVisible(ensureHost(), false);
        }, 450);
      } else if (!homeVisible() && host.getAttribute("data-visible") !== "1") {
        setVisible(host, false);
      }
    } finally {
      syncing = false;
    }
  }

  function start() {
    if (window.__mfsVipCtaStarted) { sync(); return; }
    window.__mfsVipCtaStarted = true;
    sync();
    var observer = new MutationObserver(function () { sync(); });
    observer.observe(document.documentElement, { childList: true, subtree: true });
    window.addEventListener("popstate", sync);
    setInterval(sync, 300);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
