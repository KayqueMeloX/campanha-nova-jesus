/**
 * Buyer-app home CTA for the private VIP Blessing Sanctuary.
 * The members area is a compiled static app loaded in MembersFrame and also opened as /faith-app.html.
 * This script injects the button on the home view only, and always navigates the top window.
 */
(function () {
  "use strict";
  var BUTTON_ID = "mfs-vip-blessing-cta";
  var HOME_MARKERS = ["Today's Living Word", "Draw Today's Archangel Word"];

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

  function findHomeContainer() {
    var marker = null;
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    var node;
    while ((node = walker.nextNode())) {
      var value = (node.nodeValue || "").trim();
      if (HOME_MARKERS.indexOf(value) !== -1) { marker = node.parentElement; break; }
    }
    if (!marker) return null;
    var el = marker;
    while (el && el !== document.body) {
      var style = el.getAttribute("style") || "";
      if (style.indexOf("padding-bottom: 100px") !== -1 || style.indexOf("padding-bottom:100px") !== -1) return el;
      el = el.parentElement;
    }
    return marker.parentElement;
  }

  function ensureStyles() {
    if (document.getElementById("mfs-vip-blessing-cta-style")) return;
    var style = document.createElement("style");
    style.id = "mfs-vip-blessing-cta-style";
    style.textContent = [
      "@keyframes mfsVipPulse {",
      "  0%, 100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(240,208,128,0.55), 0 10px 28px rgba(201,168,76,0.45); }",
      "  50% { transform: scale(1.025); box-shadow: 0 0 0 12px rgba(240,208,128,0), 0 14px 36px rgba(240,208,128,0.7); }",
      "}",
      "#" + BUTTON_ID + " {",
      "  display: block; width: calc(100% - 32px); max-width: 508px; margin: 16px auto 8px;",
      "  padding: 18px 18px 16px; border: 2px solid #f0d080; border-radius: 18px; cursor: pointer;",
      "  background: linear-gradient(135deg, #f0d080 0%, #c9a84c 48%, #f6e2a2 100%);",
      "  color: #1a1200; text-align: center; font-family: 'Playfair Display', Georgia, serif;",
      "  animation: mfsVipPulse 1.8s ease-in-out infinite;",
      "}",
      "#" + BUTTON_ID + " .mfs-vip-title { display: block; font-size: 20px; font-weight: 700; line-height: 1.25; }",
      "#" + BUTTON_ID + " .mfs-vip-sub { display: block; margin-top: 6px; font-family: Manrope, sans-serif; font-size: 13px; font-weight: 600; color: #3b2a08; }",
    ].join("\n");
    document.head.appendChild(style);
  }

  function buildButton() {
    var btn = document.createElement("button");
    btn.id = BUTTON_ID;
    btn.type = "button";
    btn.setAttribute("aria-label", "Unlock Your Private VIP Blessing");
    btn.innerHTML = '<span class="mfs-vip-title">👑 Unlock Your Private VIP Blessing</span><span class="mfs-vip-sub">Watch the 2-Minute Sanctuary Message →</span>';
    btn.addEventListener("click", goVip);
    return btn;
  }

  function sync() {
    var home = findHomeContainer();
    var existing = document.getElementById(BUTTON_ID);
    if (!home) {
      if (existing) existing.remove();
      return;
    }
    ensureStyles();
    if (existing && existing.parentElement === home && home.firstElementChild === existing) return;
    if (existing) existing.remove();
    home.insertBefore(buildButton(), home.firstChild);
  }

  function start() {
    sync();
    var observer = new MutationObserver(function () { sync(); });
    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("popstate", sync);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
