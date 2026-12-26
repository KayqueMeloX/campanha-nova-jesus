/**
 * Buyer-app home CTA for the private VIP Blessing Sanctuary.
 * The compiled members app hydrates a login shell, then client-renders home.
 * React owns that tree, so the button lives in a body-level host React cannot wipe.
 *
 * Home detection must read textContent (or a case-folded innerText). The home
 * heading uses text-transform:uppercase, so innerText is "TODAY'S LIVING WORD"
 * and a case-sensitive innerText match misses it. The 450ms hide timer would
 * then remove the CTA about a second after the home screen appeared.
 *
 * The host is sticky with a high z-index. Leaving it visible on the 21-Day
 * view, even for the hydration grace period, lets a short scroll slide
 * "Back to Sanctuary Home" underneath the button. Other tabs and fullscreen
 * overlays therefore hide the CTA immediately. While the CTA is on Home, the
 * app header sticks below it so the two bars never occupy the same strip.
 */
(function () {
  "use strict";
  var HOST_ID = "mfs-vip-blessing-host";
  var BUTTON_ID = "mfs-vip-blessing-cta";
  var STYLE_ID = "mfs-vip-blessing-cta-style";
  var HOME_MARKERS = ["today's living word", "draw today's archangel word"];
  var LOGIN_MARKERS = ["enter my sanctuary"];
  var OTHER_VIEW_MARKERS = [
    "back to sanctuary home",
    "your library",
    "studio audio ready",
    "sanctuary prayer & altar",
  ];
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

  function normalize(value) {
    return String(value || "").replace(/\s+/g, " ").toLowerCase();
  }

  function pageText() {
    var body = document.body;
    if (!body) return "";
    // textContent keeps the source casing; innerText applies CSS transforms.
    return normalize((body.textContent || "") + " " + (body.innerText || ""));
  }

  function hasMarker(text, markers) {
    for (var i = 0; i < markers.length; i++) {
      if (text.indexOf(markers[i]) !== -1) return true;
    }
    return false;
  }

  function homeVisible() {
    var text = pageText();
    if (hasMarker(text, HOME_MARKERS)) return true;
    return false;
  }

  function loginVisible() {
    var text = pageText();
    return hasMarker(text, LOGIN_MARKERS) && !hasMarker(text, HOME_MARKERS);
  }

  function otherViewVisible() {
    return hasMarker(pageText(), OTHER_VIEW_MARKERS);
  }

  function overlayVisible() {
    if (!document.body) return false;
    var nodes = document.body.getElementsByTagName("*");
    for (var i = 0; i < nodes.length; i++) {
      var style = nodes[i].getAttribute("style") || "";
      if (/position:\s*fixed/i.test(style) && /inset:\s*0/i.test(style)) return true;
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
      "  padding: 12px 16px 10px;",
      "  background: linear-gradient(180deg, rgba(18,14,10,0.96), rgba(18,14,10,0.88));",
      "  border-bottom: 1px solid rgba(232,208,138,0.18);",
      "}",
      "#" + HOST_ID + "[data-visible='1'] { display: block; }",
      "#" + BUTTON_ID + " {",
      "  display: block; width: 100%; max-width: 560px; margin: 0 auto;",
      "  padding: 18px 20px 16px; border: 1px solid #f0d080; border-radius: 20px; cursor: pointer;",
      "  background: linear-gradient(135deg, #f6e2a2 0%, #e0c06a 42%, #c9a84c 100%);",
      "  color: #1a1200; text-align: center; font-family: 'Cormorant Garamond', 'Playfair Display', Georgia, serif;",
      "  box-shadow: 0 12px 28px rgba(168,132,47,0.35);",
      "  animation: mfsVipPulse 1.8s ease-in-out infinite;",
      "}",
      "#" + BUTTON_ID + " .mfs-vip-title { display: block; font-size: 20px; font-weight: 700; line-height: 1.15; }",
      "@media (min-width: 720px) { #" + BUTTON_ID + " .mfs-vip-title { font-size: 24px; } }",
      "#" + BUTTON_ID + " .mfs-vip-sub { display: block; margin-top: 6px; font-family: Manrope, sans-serif; font-size: 13px; font-weight: 700; color: #3b2a08; letter-spacing: 0.02em; }",
      "body[data-mfs-vip-cta='1'] div[style*='position: sticky'][style*='z-index: 100'] {",
      "  top: var(--mfs-vip-cta-offset, 0px) !important;",
      "}",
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
    var offset = 0;
    if (visible) {
      offset = Math.ceil(host.getBoundingClientRect().height || host.offsetHeight || 0);
      document.body.setAttribute("data-mfs-vip-cta", "1");
    } else {
      document.body.removeAttribute("data-mfs-vip-cta");
    }
    document.documentElement.style.setProperty("--mfs-vip-cta-offset", offset + "px");
  }

  function hideNow(host) {
    if (hideTimer) { clearTimeout(hideTimer); hideTimer = 0; }
    setVisible(host, false);
  }

  function sync() {
    if (syncing || typeof document === "undefined" || !document.body) return;
    syncing = true;
    try {
      ensureStyles();
      var host = ensureHost();
      if (homeVisible() && !overlayVisible() && !otherViewVisible()) {
        if (hideTimer) { clearTimeout(hideTimer); hideTimer = 0; }
        setVisible(host, true);
      } else if (loginVisible() || overlayVisible() || otherViewVisible()) {
        hideNow(host);
      } else if (host.getAttribute("data-visible") === "1" && !hideTimer) {
        // Keep the button through the compiled app's hydration swap, then hide on other tabs.
        hideTimer = setTimeout(function () {
          hideTimer = 0;
          if (!homeVisible() || overlayVisible() || otherViewVisible()) setVisible(ensureHost(), false);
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
    observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
    window.addEventListener("popstate", sync);
    window.addEventListener("resize", sync);
    setInterval(sync, 300);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
