/**
 * My Faith Sanctuary members app.
 * Vanilla rebuild of the compiled buyer app so every entry path can share one premium UI
 * without depending on the retired hashed React bundle.
 */
(function () {
  "use strict";

  var DATA = window.FAITH_APP_DATA;
  var ROOT = document.getElementById("mfs-app-root");
  if (!DATA || !ROOT) return;

  var state = {
    session: null,
    tab: "home",
    paidBanner: false,
    overlay: null,
    book: null,
    chapter: 0,
    fontSize: 17,
    day: 1,
    completedDays: [1],
    track: 0,
    playing: false,
    currentTime: 0,
    duration: 40,
    ambient: null,
    ambientVolume: 0.5,
    ambientTimer: 0,
    sos: null,
    prayers: [],
    journal: "",
    journalSaved: false,
    oraclePick: null,
    debtAmount: "5000",
    debtDays: 30,
    ritualLeft: 300,
    ritualRunning: true,
    warTone: false,
    chatOpen: false,
    chatDraft: "",
    chat: [{ sender: "bot", text: "Hello beloved! I'm Grace from Sanctuary Support ✨ Need help accessing your 21-Day Journey, your books, or your audio prayers? I'm right here with you!" }],
    loginEmail: "",
    loginName: "",
    loginError: "",
    loginBusy: false
  };

  var audioEl = null;
  var ambientNodes = null;
  var warCtx = null;
  var ritualTimer = 0;
  var ambientTimeout = 0;
  var touchX = null;

  function $(html) {
    var wrap = document.createElement("div");
    wrap.innerHTML = html.trim();
    return wrap.firstElementChild;
  }

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function readJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }

  function emailKey() {
    return state.session && state.session.email ? state.session.email.toLowerCase().trim() : "";
  }

  function greeting() {
    var hour = new Date().getHours();
    if (hour < 12) return { hello: "Good morning", line: "The Lord is your strength today." };
    if (hour < 18) return { hello: "Good afternoon", line: "Pause for a moment — He is with you." };
    return { hello: "Good evening", line: "Lay down today's weight. Rest in His peace." };
  }

  function displayName() {
    if (!state.session) return "Beloved";
    return state.session.name || (state.session.email || "").split("@")[0] || "Beloved";
  }

  function formatTime(seconds) {
    var s = Math.max(0, Math.floor(seconds || 0));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  }

  function loadSession() {
    try {
      var params = new URLSearchParams(window.location.search);
      if (params.get("success") === "true" || params.has("session_id") || params.get("paid") === "true" || ((params.get("email") || "").indexOf("@") !== -1)) {
        var paid = {
          email: params.get("email") || "member@faith-app.com",
          name: params.get("name") || "Beloved Member",
          plan: "seed-100"
        };
        writeJson("faith_app_session", paid);
        state.paidBanner = true;
        return paid;
      }
      return readJson("faith_app_session", null);
    } catch (e) {
      return null;
    }
  }

  function loadMemberState() {
    var email = emailKey();
    var daysKey = email ? "faith_completed_days_" + email : "faith_completed_days";
    state.completedDays = readJson(daysKey, null) || readJson("faith_completed_days", [1]);
    var prayerKey = email ? "faith_prayer_requests_" + email : "faith_prayer_requests";
    state.prayers = readJson(prayerKey, null) || readJson("faith_prayer_requests", [
      { id: "1", text: "Protection and favor over my family and children", answered: true, date: "Yesterday" },
      { id: "2", text: "Supernatural financial breakthrough and wisdom", answered: false, date: "Today" }
    ]);
    var journalKey = email ? "faith_journal_" + email : "faith_journal";
    try {
      state.journal = (email && localStorage.getItem(journalKey)) || localStorage.getItem("faith_journal") || "";
    } catch (e) {
      state.journal = "";
    }
  }

  function persistDays() {
    writeJson("faith_completed_days", state.completedDays);
    if (emailKey()) writeJson("faith_completed_days_" + emailKey(), state.completedDays);
  }

  function persistPrayers() {
    writeJson("faith_prayer_requests", state.prayers);
    if (emailKey()) writeJson("faith_prayer_requests_" + emailKey(), state.prayers);
  }

  function persistJournal() {
    try {
      localStorage.setItem("faith_journal", state.journal);
      if (emailKey()) localStorage.setItem("faith_journal_" + emailKey(), state.journal);
    } catch (e) {}
    state.journalSaved = true;
    render();
    setTimeout(function () { state.journalSaved = false; render(); }, 2000);
  }

  function stopAmbient() {
    if (ambientNodes && ambientNodes.stop) ambientNodes.stop();
    ambientNodes = null;
    state.ambient = null;
    if (ambientTimeout) { clearTimeout(ambientTimeout); ambientTimeout = 0; }
  }

  function startAmbient(kind) {
    if (state.ambient === kind) { stopAmbient(); render(); return; }
    stopAmbient();
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    var ctx = new Ctx();
    ctx.resume();
    var gain = ctx.createGain();
    gain.gain.value = state.ambientVolume;
    gain.connect(ctx.destination);
    var stops = [];
    if (kind === "rain" || kind === "night") {
      var buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
      var data = buffer.getChannelData(0);
      var last = 0;
      for (var i = 0; i < data.length; i++) {
        var white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = kind === "rain" ? white * 0.18 : last * 2.8;
      }
      var src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      var filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = kind === "rain" ? 1600 : 500;
      src.connect(filter);
      if (kind === "night") {
        var lfo = ctx.createOscillator();
        lfo.frequency.value = 0.08;
        var lfoGain = ctx.createGain();
        lfoGain.gain.value = 0.35;
        lfo.connect(lfoGain);
        var nightGain = ctx.createGain();
        nightGain.gain.value = 0.5;
        lfoGain.connect(nightGain.gain);
        filter.connect(nightGain);
        nightGain.connect(gain);
        lfo.start();
        stops.push(function () { lfo.stop(); lfo.disconnect(); });
      } else {
        filter.connect(gain);
      }
      src.start();
      stops.push(function () { src.stop(); src.disconnect(); filter.disconnect(); });
    } else if (kind === "harp") {
      [220, 277.18, 329.63, 440].forEach(function (freq, idx) {
        var osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.value = freq;
        var g = ctx.createGain();
        g.gain.value = 0.08;
        var wobble = ctx.createOscillator();
        wobble.frequency.value = 0.15 + idx * 0.05;
        var wobbleGain = ctx.createGain();
        wobbleGain.gain.value = 0.04;
        wobble.connect(wobbleGain);
        wobbleGain.connect(g.gain);
        osc.connect(g);
        g.connect(gain);
        osc.start();
        wobble.start();
        stops.push(function () { osc.stop(); wobble.stop(); osc.disconnect(); wobble.disconnect(); });
      });
    }
    ambientNodes = {
      ctx: ctx,
      gain: gain,
      stop: function () {
        stops.forEach(function (fn) { try { fn(); } catch (e) {} });
        gain.disconnect();
        ctx.close();
      }
    };
    state.ambient = kind;
    if (state.ambientTimer) {
      ambientTimeout = setTimeout(function () { stopAmbient(); state.ambientTimer = 0; render(); }, state.ambientTimer * 60 * 1000);
    }
    render();
  }

  function ensureAudio() {
    if (audioEl) return audioEl;
    audioEl = document.createElement("audio");
    audioEl.preload = "auto";
    audioEl.addEventListener("timeupdate", function () {
      state.currentTime = Math.floor(audioEl.currentTime || 0);
      if (audioEl.duration && !isNaN(audioEl.duration)) state.duration = Math.floor(audioEl.duration);
      var stamp = document.getElementById("mfs-audio-now");
      var range = document.getElementById("mfs-audio-range");
      if (stamp) stamp.textContent = formatTime(state.currentTime);
      if (range) range.value = String(state.currentTime);
    });
    audioEl.addEventListener("ended", function () {
      if (state.track < DATA.tracks.length - 1) selectTrack(state.track + 1);
      else { state.playing = false; state.currentTime = 0; render(); }
    });
    audioEl.addEventListener("play", function () { state.playing = true; });
    audioEl.addEventListener("pause", function () { state.playing = false; });
    document.body.appendChild(audioEl);
    return audioEl;
  }

  function selectTrack(index) {
    var track = DATA.tracks[index];
    if (!track) return;
    state.track = index;
    state.currentTime = 0;
    var el = ensureAudio();
    el.src = track.audioUrl;
    el.currentTime = 0;
    el.play().then(function () { state.playing = true; render(); }).catch(function () { state.playing = false; render(); });
  }

  function togglePlay() {
    var el = ensureAudio();
    var track = DATA.tracks[state.track];
    if (!el.src) el.src = track.audioUrl;
    if (state.playing) { el.pause(); state.playing = false; }
    else el.play().then(function () { state.playing = true; render(); }).catch(function () { state.playing = false; render(); });
    render();
  }

  function toggleWarTone() {
    if (state.warTone) {
      if (warCtx) warCtx.close();
      warCtx = null;
      state.warTone = false;
      render();
      return;
    }
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    warCtx = new Ctx();
    warCtx.resume();
    var osc = warCtx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = 528;
    var gain = warCtx.createGain();
    gain.gain.value = 0.04;
    osc.connect(gain);
    gain.connect(warCtx.destination);
    osc.start();
    state.warTone = true;
    render();
  }

  function startRitualClock() {
    stopRitualClock();
    ritualTimer = setInterval(function () {
      if (!state.ritualRunning || state.overlay !== "ritual") return;
      if (state.ritualLeft > 0) {
        state.ritualLeft -= 1;
        var node = document.getElementById("mfs-ritual-time");
        if (node) node.textContent = Math.floor(state.ritualLeft / 60) + ":" + String(state.ritualLeft % 60).padStart(2, "0");
        if (state.ritualLeft === 240 || state.ritualLeft === 120 || state.ritualLeft === 0) render();
      }
    }, 1000);
  }

  function stopRitualClock() {
    if (ritualTimer) { clearInterval(ritualTimer); ritualTimer = 0; }
  }

  function openBook(book) {
    state.book = book;
    state.chapter = 0;
    state.overlay = "reader";
    render();
  }

  function findBook(id, fallbackIndex) {
    return DATA.books.find(function (book) { return book.id === id; }) || DATA.books[fallbackIndex] || DATA.books[0];
  }

  function setTab(tab) {
    state.tab = tab;
    window.scrollTo(0, 0);
    render();
  }

  function login(event) {
    event.preventDefault();
    var email = state.loginEmail.trim().toLowerCase();
    if (email.indexOf("@") === -1 || email.indexOf(".") === -1) {
      state.loginError = "Please enter a valid email address.";
      render();
      return;
    }
    state.loginError = "";
    state.loginBusy = true;
    render();
    setTimeout(function () {
      var name = state.loginName.trim();
      var saved = readJson("faith_user_" + email, null);
      if (!name && saved && saved.name) name = saved.name;
      if (!name) {
        var local = email.split("@")[0] || "Believer";
        name = local.charAt(0).toUpperCase() + local.slice(1);
      }
      writeJson("faith_user_" + email, { email: email, name: name });
      var session = { email: email, name: name, plan: "seed-100" };
      writeJson("faith_app_session", session);
      state.session = session;
      state.loginBusy = false;
      loadMemberState();
      render();
    }, 400);
  }

  function sendChat(event) {
    event.preventDefault();
    var text = state.chatDraft.trim();
    if (!text) return;
    state.chat.push({ sender: "user", text: text });
    state.chatDraft = "";
    render();
    setTimeout(function () {
      var reply = "I hear you! All your sacred materials, including the 21-Day Activation, 7 Audio Prayers, and Vault Books, are completely unlocked for your lifetime walk. If you need any personal assistance, write to support.fakko.solutions@gmail.com anytime!";
      var lower = text.toLowerCase();
      if (lower.indexOf("audio") !== -1 || lower.indexOf("listen") !== -1) reply = "You can tap the 'Audio' tab below to listen to all 7 Guided Audio Prayers or turn on the real-time 'Heavenly Sounds' ambient frequencies!";
      else if (lower.indexOf("book") !== -1 || lower.indexOf("read") !== -1 || lower.indexOf("pdf") !== -1) reply = "Under the 'Library' tab, click 'Read in app' on any book to enjoy the full chapters with adjustable text size!";
      else if (lower.indexOf("journey") !== -1 || lower.indexOf("day") !== -1) reply = "Tap the 'Journey' tab to follow your 21-Day Activation Plan. You can check off each day as you pray and decree!";
      state.chat.push({ sender: "bot", text: reply });
      render();
    }, 600);
  }

  function certificateNo() {
    var email = (state.session && state.session.email) || "";
    var hash = email.split("").reduce(function (acc, ch) { return ((acc << 5) - acc) + ch.charCodeAt(0); }, 0);
    return "COV-" + Math.abs(hash).toString(16).toUpperCase().padStart(8, "0");
  }

  function renderLogin() {
    ROOT.innerHTML = "";
    ROOT.appendChild($(`
      <div class="mfs-login">
        <div class="mfs-card mfs-login-card">
          <div class="mfs-mark" style="margin:0 auto">✦</div>
          <h1>My Faith Sanctuary</h1>
          <p class="mfs-muted">Member Area — Access your 21-Day Activation, Vault Books & Guided Audios</p>
          <form id="mfs-login-form">
            <p class="mfs-muted" style="text-align:center">Enter your email to access your Sanctuary and track your progress:</p>
            <input class="mfs-field" id="mfs-login-email" type="email" placeholder="you@email.com" required autocomplete="email" value="${esc(state.loginEmail)}" />
            <input class="mfs-field" id="mfs-login-name" type="text" placeholder="Your Full Name (Optional)" autocomplete="name" value="${esc(state.loginName)}" />
            ${state.loginError ? `<p class="mfs-error">${esc(state.loginError)}</p>` : ""}
            <button class="mfs-btn-gold" type="submit" ${state.loginBusy ? "disabled" : ""}>${state.loginBusy ? "Accessing Sanctuary..." : "Enter My Sanctuary →"}</button>
          </form>
        </div>
      </div>
    `));
    ROOT.querySelector("#mfs-login-email").addEventListener("input", function (e) { state.loginEmail = e.target.value; });
    ROOT.querySelector("#mfs-login-name").addEventListener("input", function (e) { state.loginName = e.target.value; });
    ROOT.querySelector("#mfs-login-form").addEventListener("submit", login);
  }

  function homeView() {
    var g = greeting();
    var name = displayName();
    return `
      <section class="mfs-hero">
        <img src="${esc(DATA.images.hero)}" alt="Golden sunrise" />
        <div class="mfs-hero-shade"></div>
        <div class="mfs-hero-copy">
          <p class="mfs-kicker"><span class="mfs-marker">Today's Living Word</span></p>
          <blockquote>"The Lord will fight for you; you need only to be still."</blockquote>
          <cite>— Exodus 14:14</cite>
        </div>
      </section>
      <div class="mfs-main mfs-shell">
        <div class="mfs-greeting">
          <h1>${esc(g.hello)}, ${esc(name)}</h1>
          <p>${esc(g.line)}</p>
        </div>
        <article class="mfs-card mfs-habit" data-open="oracle" role="button" tabindex="0">
          <div class="mfs-habit-icon">✦</div>
          <div class="mfs-habit-copy">
            <span class="mfs-badge">Daily habit</span>
            <h3>Draw Today's Archangel Word</h3>
            <p>Tap to reveal your personalized seal & blessing for today.</p>
          </div>
          <span class="mfs-arrow">→</span>
        </article>
        <div class="mfs-grid-2">
          <article class="mfs-card mfs-tile night" data-open="war" role="button" tabindex="0">
            <div class="mfs-tile-icon">☾</div>
            <h3>Midnight War Room</h3>
            <p>For fear, insomnia & 528Hz peaceful rest.</p>
          </article>
          <article class="mfs-card mfs-tile" data-open="debt" role="button" tabindex="0">
            <div class="mfs-tile-icon">◇</div>
            <h3>Debt Freedom Plan</h3>
            <p>Calculate supernatural release & seed sowing.</p>
          </article>
        </div>
        <article class="mfs-card mfs-practice">
          <div>
            <span class="mfs-badge">Daily practice</span>
            <h3 style="margin:8px 0 4px;font-family:var(--font-display);font-size:24px">5-Minute Morning Sacred Ritual</h3>
            <p class="mfs-muted">Live countdown timer + decree & breathwork.</p>
          </div>
          <button class="mfs-btn-gold" data-open="ritual" type="button">Start ▶</button>
        </article>
        <article class="mfs-card mfs-cert-row">
          <div>
            <h3 style="margin:0;font-family:var(--font-display);font-size:22px">Certificate of Divine Covenant</h3>
            <p class="mfs-muted">Personalized record for ${esc(name)}</p>
          </div>
          <button class="mfs-btn-ghost" data-open="certificate" type="button">View</button>
        </article>
        <button class="mfs-btn-gold mfs-btn-block" data-tab="journey" type="button">
          <strong>21-Day Activation Journey →</strong>
          <span>Daily step-by-step path to unlock supernatural harvest.</span>
        </button>
        <div class="mfs-section-head">
          <div>
            <h2>Faith Community Miracles</h2>
            <p class="mfs-page-lead" style="margin:4px 0 0">Real breakthroughs reported by members walking this covenant.</p>
          </div>
          <button class="mfs-btn-ghost" id="mfs-share-miracle" type="button">+ Share Yours</button>
        </div>
        ${DATA.miracles.map(function (item) {
          return `<article class="mfs-miracle"><header><strong>${esc(item.name)}</strong><span class="mfs-chip">${esc(item.miracleType)}</span></header><p class="mfs-muted">${esc(item.location)} · ${esc(item.date)}</p><p>${esc(item.story)}</p><p class="mfs-meta">${esc(item.amountOrFocus)}</p></article>`;
        }).join("")}
        <div class="mfs-section-head"><h2>Continue Your Sacred Journey</h2></div>
        <div class="mfs-covers">
          ${DATA.books.slice(0, 4).map(function (book) {
            return `<article class="mfs-cover" data-tab="library"><img src="${esc(book.cover)}" alt="${esc(book.title)}" /><span>${esc(book.title)}</span></article>`;
          }).join("")}
        </div>
      </div>
    `;
  }

  function journeyView() {
    var day = DATA.days.find(function (item) { return item.day === state.day; }) || DATA.days[0];
    var pct = Math.round(state.completedDays.length / 21 * 100);
    var done = state.completedDays.indexOf(day.day) !== -1;
    return `
      <div class="mfs-main mfs-shell">
        <button class="mfs-btn-ghost" data-tab="home" type="button">← Back to Sanctuary Home</button>
        <h1 class="mfs-page-title">21-Day Activation Journey</h1>
        <p class="mfs-page-lead">Complete one sacred day at a time to permanently establish supernatural abundance in your life.</p>
        <article class="mfs-card">
          <div class="mfs-cert-row"><strong>Your Spiritual Progress</strong><span>${state.completedDays.length} of 21 Days (${pct}%)</span></div>
          <div class="mfs-progress" style="margin-top:10px"><span style="width:${pct}%"></span></div>
        </article>
        <div class="mfs-days">
          ${DATA.days.map(function (item) {
            var cls = "mfs-day" + (item.day === state.day ? " current" : "") + (state.completedDays.indexOf(item.day) !== -1 ? " done" : "");
            return `<button class="${cls}" data-day="${item.day}" type="button">${item.day}</button>`;
          }).join("")}
        </div>
        <article class="mfs-card">
          <span class="mfs-badge">Day ${day.day} focus</span>
          <h2 style="margin-top:10px">${esc(day.title)}</h2>
          <p class="mfs-meta">${esc(day.focus)}</p>
          <p class="mfs-scripture">${esc(day.scripture)}</p>
          <p>${esc(day.teaching)}</p>
          <p class="mfs-lead">Speak this out loud:</p>
          <p class="mfs-scripture">${esc(day.declaration)}</p>
          ${done ? `<p class="mfs-chip">✓ Day ${day.day} Completed & Sealed</p>` : `<button class="mfs-btn-gold" id="mfs-complete-day" type="button">Mark Day ${day.day} as Completed →</button>`}
          <div class="mfs-row" style="margin-top:14px">
            <button class="mfs-btn-ghost" data-day="${Math.max(1, day.day - 1)}" type="button">← Previous (Day ${Math.max(1, day.day - 1)})</button>
            <button class="mfs-btn-ghost" data-day="${Math.min(21, day.day + 1)}" type="button">Next (Day ${Math.min(21, day.day + 1)}) →</button>
          </div>
        </article>
      </div>
    `;
  }

  function libraryView() {
    var items = [
      { title: "Faith & Abundance Blueprint", tag: "FREE", desc: "Complete 21-day program with daily biblical activations", icon: "☰", action: "journey" },
      { title: "Your Personalized Manifestation Script", tag: "INCLUDED", desc: "Based on your personal quiz answers & spiritual profile", icon: "✦", action: "front" },
      { title: "777 Biblical Affirmations", tag: "BONUS", desc: "Daily declarations for wealth, health & divine peace", icon: "✝", action: "plan" },
      { title: "Sacred Morning Ritual", tag: "BONUS", desc: "5-minute routine that transforms your mornings", icon: "☀", action: "ritual" },
      { title: "Miracle Journal (Digital)", tag: "INCLUDED", desc: "Track God's faithfulness & answer prayers daily", icon: "✎", action: "pray" },
      { title: "Prophetic Wealth Code", tag: "INCLUDED", desc: "Unlock hidden biblical principles of supernatural abundance", icon: "◆", action: "wealth" }
    ];
    return `
      <div class="mfs-main mfs-shell">
        <h1 class="mfs-page-title">Your Library</h1>
        <p class="mfs-page-lead">All your digital materials, ready to access. Tap any item below to open.</p>
        ${items.map(function (item) {
          return `<article class="mfs-lib-item" data-lib="${item.action}" role="button" tabindex="0"><div class="mfs-lib-icon">${item.icon}</div><div style="flex:1"><h3>${esc(item.title)} <span class="mfs-badge">${esc(item.tag)}</span></h3><p>${esc(item.desc)}</p></div><span class="mfs-arrow">→</span></article>`;
        }).join("")}
        <div class="mfs-section-head"><h2>Kingdom Vault Volumes</h2></div>
        <p class="mfs-page-lead">Interactive sacred book reader with chapters, scripture anchors & PDF downloads.</p>
        ${DATA.books.map(function (book) {
          return `<article class="mfs-book"><img src="${esc(book.cover)}" alt="${esc(book.title)}" /><div style="flex:1"><div class="mfs-meta">${esc(book.badge)} · ${book.chapters.length} chapters · ${book.pagesCount} pages</div><h3>${esc(book.title)}</h3><p>${esc(book.subtitle)}</p><div class="mfs-book-actions"><button class="mfs-btn-gold" data-book="${esc(book.id)}" type="button">Read in app</button><button class="mfs-btn-ghost" data-pdf="${esc(book.title)}" type="button">PDF</button></div></div></article>`;
        }).join("")}
      </div>
    `;
  }

  function audioView() {
    var track = DATA.tracks[state.track] || DATA.tracks[0];
    return `
      <div class="mfs-main mfs-shell">
        <h1 class="mfs-page-title">Guided Audio Prayers</h1>
        <p class="mfs-page-lead">7 Spirit-led audio activations with clear studio vocal narration and biblical declarations.</p>
        <article class="mfs-card mfs-player">
          <div class="mfs-cert-row"><span class="mfs-chip">● STUDIO AUDIO READY</span><span class="mfs-meta">Track ${state.track + 1} of ${DATA.tracks.length}</span></div>
          <div class="mfs-player-controls">
            <button class="mfs-round" id="mfs-prev-track" type="button" aria-label="Previous track" ${state.track === 0 ? "disabled" : ""}>⏮</button>
            <button class="mfs-play" id="mfs-play-track" type="button" aria-label="${state.playing ? "Pause" : "Play"}">${state.playing ? "❚❚" : "▶"}</button>
            <button class="mfs-round" id="mfs-next-track" type="button" aria-label="Next track" ${state.track === DATA.tracks.length - 1 ? "disabled" : ""}>⏭</button>
          </div>
          <h2>${esc(track.title)}</h2>
          <p class="mfs-lead">Scriptural Anchor: ${esc(track.verse)}</p>
          <div class="mfs-wave">${[8,14,20,12,22,10,18,7,16,11,19,9].map(function (h, i) { return `<span style="height:${state.playing ? Math.max(4, h) : 4}px"></span>`; }).join("")}</div>
          <input class="mfs-range" id="mfs-audio-range" type="range" min="0" max="${state.duration}" value="${state.currentTime}" />
          <div class="mfs-cert-row"><span id="mfs-audio-now">${formatTime(state.currentTime)}</span><span>${formatTime(state.duration)}</span></div>
          <p style="margin-top:12px"><a class="mfs-btn-ghost" href="${esc(track.audioUrl)}" download="${esc(track.title)}.wav">Download Studio Audio (${esc(track.formattedDuration)})</a></p>
          <div class="mfs-narration"><p class="mfs-kicker" style="color:var(--gold-deep)">Guided Proclamation Narration</p>"${esc(track.narration)}"</div>
        </article>
        ${DATA.tracks.map(function (item, index) {
          return `<article class="mfs-track" data-track="${index}"><div class="mfs-lib-icon">${state.track === index && state.playing ? "❚❚" : "▶"}</div><div style="flex:1"><h3>${index + 1}. ${esc(item.title)} <span class="mfs-badge">READY</span></h3><p>${esc(item.verse)}</p></div><span class="mfs-meta">${esc(item.formattedDuration)}</span></article>`;
        }).join("")}
        <article class="mfs-card mfs-ambient">
          <div class="mfs-cert-row"><h2>Heavenly Sounds — Ambient Frequencies</h2>${state.ambient ? `<span class="mfs-chip">● ACTIVE</span>` : ""}</div>
          <p class="mfs-lead">Calming continuous background sound for prayer, Bible study, and restorative sleep.</p>
          <div class="mfs-ambient-grid">
            <button class="${state.ambient === "rain" ? "active" : ""}" data-ambient="rain" type="button">Gentle Prayer Rain</button>
            <button class="${state.ambient === "harp" ? "active" : ""}" data-ambient="harp" type="button">Sacred Harp Pad</button>
            <button class="${state.ambient === "night" ? "active" : ""}" data-ambient="night" type="button">Night of Deep Peace</button>
          </div>
          ${state.ambient ? `<div style="margin-top:14px"><label class="mfs-lead">Volume <input class="mfs-range" id="mfs-ambient-vol" type="range" min="0" max="1" step="0.05" value="${state.ambientVolume}" /></label><div class="mfs-row" style="margin-top:10px"><span class="mfs-lead">Timer:</span>${[0,15,30,60].map(function (m) { return `<button class="mfs-btn-ghost" data-timer="${m}" type="button">${m === 0 ? "Off" : m + "m"}</button>`; }).join("")}</div></div>` : ""}
        </article>
      </div>
    `;
  }

  function prayView() {
    var sos = DATA.sos.find(function (item) { return item.id === state.sos; });
    return `
      <div class="mfs-main mfs-shell">
        <h1 class="mfs-page-title">Sanctuary Prayer & Altar</h1>
        <p class="mfs-page-lead">Instant prayer emergency SOS, private prayer tracking, and your sacred testimony journal.</p>
        <h2 class="mfs-section-title" style="color:#f4e6c4;margin-bottom:12px">Sanctuary SOS — Prayers for hard moments</h2>
        <div class="mfs-sos-grid">
          ${DATA.sos.map(function (item) {
            return `<button class="${state.sos === item.id ? "active" : ""}" data-sos="${esc(item.id)}" type="button">${esc(item.title)}</button>`;
          }).join("")}
        </div>
        ${sos ? `<article class="mfs-card"><p class="mfs-meta">${esc(sos.ref)}</p><p class="mfs-scripture">${esc(sos.verse)}</p><p>${esc(sos.prayer)}</p></article>` : ""}
        <article class="mfs-card">
          <h2>Prayer Request Tracker (Private on Device)</h2>
          <form id="mfs-prayer-form" class="mfs-row" style="margin:12px 0">
            <input class="mfs-field" id="mfs-prayer-input" type="text" placeholder="Lord, I ask You for..." />
            <button class="mfs-btn-gold" type="submit">Add</button>
          </form>
          ${state.prayers.map(function (item) {
            return `<div class="mfs-prayer ${item.answered ? "answered" : ""}"><div><strong>${esc(item.text)}</strong><div class="mfs-muted">${esc(item.date)}</div></div><button class="mfs-btn-ghost" data-answered="${esc(item.id)}" type="button">${item.answered ? "Answered by God! 🎉" : "Mark answered"}</button></div>`;
          }).join("")}
        </article>
        <article class="mfs-card">
          <h2>Sacred Testimony Journal</h2>
          <textarea class="mfs-textarea" id="mfs-journal" placeholder="Lord, today I bring to You... (Write your prayers, gratitude, and sudden miracles)">${esc(state.journal)}</textarea>
          <button class="mfs-btn-gold" id="mfs-save-journal" type="button" style="margin-top:12px">${state.journalSaved ? "✓ Journal Saved!" : "Save Journal Entry"}</button>
        </article>
      </div>
    `;
  }

  function overlayView() {
    if (state.overlay === "oracle") {
      var angel = state.oraclePick == null ? null : DATA.angels[state.oraclePick];
      return `<div class="mfs-overlay" data-close-overlay="1"><div class="mfs-modal" data-stop="1"><button class="mfs-close" data-close-overlay="1" type="button">✕</button><p class="mfs-kicker" style="color:var(--gold-deep)">Daily Angelic Guidance</p><h2>Draw Today's Heavenly Word</h2>${angel ? `<article class="mfs-card"><div class="mfs-cert-row"><strong>${esc(angel.angel)}</strong><span class="mfs-meta">${esc(angel.theme)}</span></div><h3>${esc(angel.title)}</h3><p class="mfs-scripture">"${esc(angel.verse)}"</p><p>${esc(angel.message)}</p><p class="mfs-lead">Today's Spoken Decree:</p><p class="mfs-scripture">"${esc(angel.decree)}"</p></article><button class="mfs-btn-gold" data-close-overlay="1" type="button">✓ Receive This Word</button>` : `<p class="mfs-lead">Quiet your heart and select one of the three celestial seals below to receive Archangel direction for this hour:</p><div class="mfs-seals">${["Protection","Provision","Direction"].map(function (label, idx) { return `<button class="mfs-seal" data-seal="${idx}" type="button"><div>✧</div><strong>Seal ${idx + 1}</strong><div class="mfs-muted">${esc(label)}</div><div class="mfs-muted">Tap to Open</div></button>`; }).join("")}</div>`}</div></div>`;
    }
    if (state.overlay === "debt") {
      var weekly = ((parseFloat(state.debtAmount) || 0) / (state.debtDays / 7)).toFixed(2);
      return `<div class="mfs-overlay" data-close-overlay="1"><div class="mfs-modal" data-stop="1"><button class="mfs-close" data-close-overlay="1" type="button">✕</button><p class="mfs-kicker" style="color:var(--gold-deep)">Kingdom Financial Protocol</p><h2>Supernatural Debt Release Planner</h2><label class="mfs-lead">Amount to Be Cancelled or Multiplied ($ USD)</label><input class="mfs-field" id="mfs-debt-amount" type="number" value="${esc(state.debtAmount)}" placeholder="e.g. 5000" /><p class="mfs-lead" style="margin-top:12px">Covenant Focus Timeline</p><div class="mfs-row">${[30,60,90].map(function (d) { return `<button class="${state.debtDays === d ? "mfs-btn-gold" : "mfs-btn-ghost"}" data-debt-days="${d}" type="button">${d} Days</button>`; }).join("")}</div><article class="mfs-card" style="margin-top:14px"><p class="mfs-kicker" style="color:var(--gold-deep)">Heavenly Strategy Projection</p><h3>$${weekly} / week of supernatural release</h3><p class="mfs-scripture">"The borrower is servant to the lender no more. Under this ${state.debtDays}-day decree, God will grant you unexpected financial ideas, debt rebates, and divine surplus."</p></article><button class="mfs-btn-gold" data-close-overlay="1" type="button" style="width:100%">✓ Lock In This Covenant Plan</button></div></div>`;
    }
    if (state.overlay === "certificate") {
      var date = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
      var holder = (state.session && (state.session.name || (state.session.email || "").split("@")[0])) || "";
      return `<div class="mfs-overlay" data-close-overlay="1"><div class="mfs-modal" data-stop="1"><button class="mfs-close" data-close-overlay="1" type="button">✕</button><div class="mfs-cert"><div class="mfs-mark" style="margin:0 auto">♛</div><p class="mfs-kicker" style="color:var(--gold-deep)">Kingdom Covenant Registry</p><h1>Certificate of Divine Covenant</h1><p class="mfs-lead">& Household Consecration</p><p class="mfs-muted">Solemnly attesting before Heaven that</p><h2>${esc(holder)}</h2><p>Has consecrated their faith and household under God's eternal covenant, claiming divine exemption from lack, total angelic protection, and peace.</p><p class="mfs-scripture">"For I know the plans I have for you, plans to prosper you and not to harm you, to give you hope and a future."</p><p class="mfs-muted">— Jeremiah 29:11</p><div class="mfs-sign"><div><em>Archangel Michael Ministry</em><p class="mfs-muted">Elder Witness</p></div><div><em>Covenant Council</em><p class="mfs-muted">Registry Seal</p></div></div><div class="mfs-cert-row" style="margin-top:10px"><span>DATE: ${esc(date)}</span><span>NO: ${esc(certificateNo())}</span></div></div><button class="mfs-btn-gold" id="mfs-print-cert" type="button" style="width:100%;margin-top:14px">Print / Save Official Certificate</button></div></div>`;
    }
    if (state.overlay === "ritual") {
      var phase = state.ritualLeft > 240 ? 1 : state.ritualLeft > 120 ? 2 : 3;
      var phaseHtml = phase === 1
        ? `<p class="mfs-kicker">Phase 1: Silence & Holy Breath (Minutes 1)</p><h2>Empty Your Chest of Worldly Noise</h2><p>"Be still, and know that I am God." (Psalm 46:10)</p><p>Take three deep breaths. Inhale God's peace. Exhale the anxiety of yesterday. You are standing before the King of Kings.</p>`
        : phase === 2
          ? `<p class="mfs-kicker">Phase 2: The Living Decree (Minutes 2–3)</p><h2>Speak Life Over Your Household</h2><p class="mfs-scripture">"Today, I declare that lack has no place in my home. The Lord orders my steps, multiplies my resources, and grants me favor with every person I encounter."</p><p>Say it out loud with faith. Your angels are responding.</p>`
          : `<p class="mfs-kicker">Phase 3: Sealing with Praise (Minutes 4–5)</p><h2>Give Thanks Before You See It</h2><p>"Now faith is the substance of things hoped for, the evidence of things not seen." (Hebrews 11:1)</p><p>Thank God right now for the answers that are already on their way. Your day is blessed, covered, and victorious.</p>`;
      return `<div class="mfs-full"><div class="mfs-ritual"><div class="mfs-ritual-bar"><span class="mfs-kicker">Morning Sacred Ritual</span><button class="mfs-btn-ghost" data-close-overlay="1" type="button">✕ Exit</button></div><div class="mfs-timer"><div><strong id="mfs-ritual-time">${Math.floor(state.ritualLeft / 60)}:${String(state.ritualLeft % 60).padStart(2, "0")}</strong><div>${state.ritualRunning ? "Breathe & Pray" : "Paused"}</div></div></div><div style="text-align:center;color:#f4e6c4">${phaseHtml}<div class="mfs-row" style="justify-content:center;margin-top:20px"><button class="mfs-btn-ghost" id="mfs-ritual-toggle" type="button">${state.ritualRunning ? "Pause Ritual" : "Resume"}</button>${state.ritualLeft === 0 ? `<button class="mfs-btn-gold" data-close-overlay="1" type="button">✓ Ritual Complete</button>` : ""}</div></div></div></div>`;
    }
    if (state.overlay === "war") {
      return `<div class="mfs-full" style="background:radial-gradient(circle at top,#152033,#0b1220)"><div class="mfs-war" style="color:#e8eef8"><div class="mfs-war-bar"><div><p class="mfs-kicker">Midnight War Room</p><p>Protocol for Insomnia, Fear & Night Peace</p></div><button class="mfs-btn-ghost" data-close-overlay="1" type="button">✕ Exit</button></div><article class="mfs-card mfs-cert-row"><div><strong>528Hz Deep Restoration Frequency</strong><p class="mfs-muted">Gentle harmonic tone to silence racing nighttime thoughts</p></div><button class="mfs-btn-gold" id="mfs-war-tone" type="button">${state.warTone ? "❚❚ Pause Tone" : "▶ Play 528Hz"}</button></article><article class="mfs-card"><p class="mfs-kicker" style="color:var(--gold-deep)">The Midnight Covering</p><h2>Psalm 91:5-6 Decree</h2><p class="mfs-scripture">"You will not fear the terror of night, nor the arrow that flies by day, nor the pestilence that stalks in the darkness... For He will command His angels concerning you to guard you in all your ways."</p></article><article class="mfs-card"><h2>3 Midnight Releases</h2><p><strong>1. The Handover of Unfinished Tasks</strong><br/>Whisper: "Lord, what I could not finish today, You will work out on my behalf while I rest."</p><p><strong>2. Rebuking Sleepless Anxiety</strong><br/>Whisper: "Spirit of worry, leave my bedroom. In peace I will lie down and sleep, for the Lord makes me dwell in safety."</p><p><strong>3. The Angelic Perimeter</strong><br/>Whisper: "Holy angels guard my windows, my door, and my children. Morning will bring fresh joy."</p></article><button class="mfs-btn-gold" data-close-overlay="1" type="button" style="width:100%">✓ Rest In His Peace Tonight</button></div></div>`;
    }
    if (state.overlay === "reader" && state.book) {
      var chapter = state.book.chapters[state.chapter] || state.book.chapters[0];
      return `<div class="mfs-full"><div class="mfs-reader"><div class="mfs-reader-bar"><div><strong>${esc(state.book.title)}</strong><div class="mfs-muted">Chapter ${state.chapter + 1} · ${state.book.pagesCount} pages</div></div><div class="mfs-row"><button class="mfs-btn-ghost" id="mfs-font-down" type="button">A-</button><button class="mfs-btn-ghost" id="mfs-font-up" type="button">A+</button><button class="mfs-btn-ghost" data-close-overlay="1" type="button">✕ Close</button></div></div><div class="mfs-chapters">${state.book.chapters.map(function (_, idx) { return `<button class="${idx === state.chapter ? "active" : ""}" data-chapter="${idx}" type="button">Chapter ${idx + 1}</button>`; }).join("")}</div><h2>${esc(chapter.title)}</h2><p class="mfs-scripture">${esc(chapter.scripture)}</p><div style="font-size:${state.fontSize}px">${chapter.text.map(function (p) { return `<p>${esc(p)}</p>`; }).join("")}</div><div class="mfs-row" style="margin-top:18px"><button class="mfs-btn-ghost" data-chapter="${Math.max(0, state.chapter - 1)}" type="button">← Previous Chapter</button>${state.chapter < state.book.chapters.length - 1 ? `<button class="mfs-btn-gold" data-chapter="${state.chapter + 1}" type="button">Next Chapter →</button>` : `<button class="mfs-btn-gold" data-close-overlay="1" type="button">✓ Complete Reading</button>`}</div></div></div>`;
    }
    return "";
  }

  function bind(root) {
    root.querySelectorAll("[data-tab]").forEach(function (el) {
      el.addEventListener("click", function () { setTab(el.getAttribute("data-tab")); });
    });
    root.querySelectorAll("[data-open]").forEach(function (el) {
      el.addEventListener("click", function () {
        var open = el.getAttribute("data-open");
        state.overlay = open;
        if (open === "oracle") state.oraclePick = null;
        if (open === "ritual") { state.ritualLeft = 300; state.ritualRunning = true; startRitualClock(); }
        render();
      });
    });
    root.querySelectorAll("[data-close-overlay]").forEach(function (el) {
      el.addEventListener("click", function (event) {
        if (el.classList.contains("mfs-overlay") && event.target !== el) return;
        closeOverlay();
      });
    });
    root.querySelectorAll("[data-stop]").forEach(function (el) {
      el.addEventListener("click", function (event) { event.stopPropagation(); });
    });
    root.querySelectorAll("[data-day]").forEach(function (el) {
      el.addEventListener("click", function () { state.day = Number(el.getAttribute("data-day")); render(); });
    });
    var complete = root.querySelector("#mfs-complete-day");
    if (complete) complete.addEventListener("click", function () {
      if (state.completedDays.indexOf(state.day) === -1) state.completedDays = state.completedDays.concat([state.day]);
      persistDays();
      render();
    });
    root.querySelectorAll("[data-lib]").forEach(function (el) {
      el.addEventListener("click", function () {
        var action = el.getAttribute("data-lib");
        if (action === "journey" || action === "pray") setTab(action);
        else if (action === "ritual") { state.overlay = "ritual"; state.ritualLeft = 300; state.ritualRunning = true; startRitualClock(); render(); }
        else if (action === "front") openBook(findBook("front", 0));
        else if (action === "plan") openBook(findBook("plan", 1));
        else if (action === "wealth") openBook(findBook("wealth", 4));
      });
    });
    root.querySelectorAll("[data-book]").forEach(function (el) {
      el.addEventListener("click", function () { openBook(findBook(el.getAttribute("data-book"), 0)); });
    });
    root.querySelectorAll("[data-pdf]").forEach(function (el) {
      el.addEventListener("click", function () { alert("Starting download for " + el.getAttribute("data-pdf") + "..."); });
    });
    var share = root.querySelector("#mfs-share-miracle");
    if (share) share.addEventListener("click", function () {
      alert("To share your personal miracle testimony, email us at support.fakko.solutions@gmail.com and we'll feature your story!");
    });
    var play = root.querySelector("#mfs-play-track");
    if (play) play.addEventListener("click", togglePlay);
    var prev = root.querySelector("#mfs-prev-track");
    if (prev) prev.addEventListener("click", function () { if (state.track > 0) selectTrack(state.track - 1); });
    var next = root.querySelector("#mfs-next-track");
    if (next) next.addEventListener("click", function () { if (state.track < DATA.tracks.length - 1) selectTrack(state.track + 1); });
    root.querySelectorAll("[data-track]").forEach(function (el) {
      el.addEventListener("click", function () { selectTrack(Number(el.getAttribute("data-track"))); });
    });
    var range = root.querySelector("#mfs-audio-range");
    if (range) range.addEventListener("input", function () {
      var el = ensureAudio();
      el.currentTime = Number(range.value);
      state.currentTime = Number(range.value);
    });
    root.querySelectorAll("[data-ambient]").forEach(function (el) {
      el.addEventListener("click", function () { startAmbient(el.getAttribute("data-ambient")); });
    });
    var vol = root.querySelector("#mfs-ambient-vol");
    if (vol) vol.addEventListener("input", function () {
      state.ambientVolume = parseFloat(vol.value);
      if (ambientNodes && ambientNodes.gain) ambientNodes.gain.gain.value = state.ambientVolume;
    });
    root.querySelectorAll("[data-timer]").forEach(function (el) {
      el.addEventListener("click", function () {
        state.ambientTimer = Number(el.getAttribute("data-timer"));
        if (ambientTimeout) clearTimeout(ambientTimeout);
        if (state.ambient && state.ambientTimer) {
          ambientTimeout = setTimeout(function () { stopAmbient(); state.ambientTimer = 0; render(); }, state.ambientTimer * 60 * 1000);
        }
      });
    });
    root.querySelectorAll("[data-sos]").forEach(function (el) {
      el.addEventListener("click", function () {
        var id = el.getAttribute("data-sos");
        state.sos = state.sos === id ? null : id;
        render();
      });
    });
    var prayerForm = root.querySelector("#mfs-prayer-form");
    if (prayerForm) prayerForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var input = root.querySelector("#mfs-prayer-input");
      if (!input.value.trim()) return;
      state.prayers = [{ id: String(Date.now()), text: input.value.trim(), answered: false, date: "Just now" }].concat(state.prayers);
      persistPrayers();
      render();
    });
    root.querySelectorAll("[data-answered]").forEach(function (el) {
      el.addEventListener("click", function () {
        var id = el.getAttribute("data-answered");
        state.prayers = state.prayers.map(function (item) { return item.id === id ? Object.assign({}, item, { answered: !item.answered }) : item; });
        persistPrayers();
        render();
      });
    });
    var journal = root.querySelector("#mfs-journal");
    if (journal) journal.addEventListener("input", function () { state.journal = journal.value; });
    var saveJournal = root.querySelector("#mfs-save-journal");
    if (saveJournal) saveJournal.addEventListener("click", persistJournal);
    root.querySelectorAll("[data-seal]").forEach(function (el) {
      el.addEventListener("click", function () { state.oraclePick = Number(el.getAttribute("data-seal")); render(); });
    });
    var debtAmount = root.querySelector("#mfs-debt-amount");
    if (debtAmount) debtAmount.addEventListener("input", function () { state.debtAmount = debtAmount.value; render(); });
    root.querySelectorAll("[data-debt-days]").forEach(function (el) {
      el.addEventListener("click", function () { state.debtDays = Number(el.getAttribute("data-debt-days")); render(); });
    });
    var printBtn = root.querySelector("#mfs-print-cert");
    if (printBtn) printBtn.addEventListener("click", function () { window.print(); });
    var ritualToggle = root.querySelector("#mfs-ritual-toggle");
    if (ritualToggle) ritualToggle.addEventListener("click", function () { state.ritualRunning = !state.ritualRunning; render(); });
    var warTone = root.querySelector("#mfs-war-tone");
    if (warTone) warTone.addEventListener("click", toggleWarTone);
    root.querySelectorAll("[data-chapter]").forEach(function (el) {
      el.addEventListener("click", function () { state.chapter = Number(el.getAttribute("data-chapter")); render(); });
    });
    var fontUp = root.querySelector("#mfs-font-up");
    if (fontUp) fontUp.addEventListener("click", function () { state.fontSize = Math.min(24, state.fontSize + 1); render(); });
    var fontDown = root.querySelector("#mfs-font-down");
    if (fontDown) fontDown.addEventListener("click", function () { state.fontSize = Math.max(14, state.fontSize - 1); render(); });
    var reader = root.querySelector(".mfs-reader");
    if (reader) {
      reader.addEventListener("touchstart", function (e) { touchX = e.touches[0] ? e.touches[0].clientX : null; });
      reader.addEventListener("touchend", function (e) {
        var end = e.changedTouches[0];
        if (touchX == null || !end || !state.book) { touchX = null; return; }
        var delta = touchX - end.clientX;
        if (delta > 50 && state.chapter < state.book.chapters.length - 1) state.chapter += 1;
        if (delta < -50 && state.chapter > 0) state.chapter -= 1;
        touchX = null;
        render();
      });
    }
    var bannerClose = root.querySelector("#mfs-banner-close");
    if (bannerClose) bannerClose.addEventListener("click", function () { state.paidBanner = false; render(); });
    var chatToggle = root.querySelector("#mfs-chat-toggle");
    if (chatToggle) chatToggle.addEventListener("click", function () { state.chatOpen = !state.chatOpen; render(); });
    var chatClose = root.querySelector("#mfs-chat-close");
    if (chatClose) chatClose.addEventListener("click", function () { state.chatOpen = false; render(); });
    var chatForm = root.querySelector("#mfs-chat-form");
    if (chatForm) chatForm.addEventListener("submit", sendChat);
    var chatInput = root.querySelector("#mfs-chat-input");
    if (chatInput) chatInput.addEventListener("input", function () { state.chatDraft = chatInput.value; });
  }

  function closeOverlay() {
    if (state.overlay === "war" && warCtx) { warCtx.close(); warCtx = null; state.warTone = false; }
    if (state.overlay === "ritual") stopRitualClock();
    state.overlay = null;
    state.book = null;
    render();
  }

  function render() {
    if (!state.session) { renderLogin(); return; }
    var body = state.tab === "journey" ? journeyView()
      : state.tab === "library" ? libraryView()
      : state.tab === "audio" ? audioView()
      : state.tab === "pray" ? prayView()
      : homeView();
    ROOT.innerHTML = `
      <div class="mfs-app">
        ${state.paidBanner ? `<div class="mfs-banner"><div><strong>Payment Confirmed!</strong> Welcome to your Sacred Sanctuary. All 21 Days, Library Vault & Guided Audios are 100% unlocked for you.</div><button id="mfs-banner-close" type="button">✕</button></div>` : ""}
        <header class="mfs-topbar"><div class="mfs-topbar-inner mfs-shell"><div class="mfs-brand"><span class="mfs-mark">✦</span><strong>My Faith Sanctuary</strong></div><div class="mfs-user-row"><div class="mfs-user">${esc(displayName())}</div><button class="mfs-support-link" id="mfs-chat-toggle" type="button" aria-label="Need help? Chat with support">Support</button></div></div></header>
        <main>${body}</main>
        <nav class="mfs-nav"><div class="mfs-nav-inner">
          ${[
            ["home","Home",'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11.5 12 4l8 7.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z"/></svg>'],
            ["journey","21-Day",'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/></svg>'],
            ["library","Library",'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h6v16H5zM13 4h6v16h-6z"/></svg>'],
            ["audio","Audio",'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V6l10-2v12"/><circle cx="7" cy="18" r="2.2"/><circle cx="17" cy="16" r="2.2"/></svg>'],
            ["pray","Pray",'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-4.4-7-10a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 5.6-7 10-7 10z"/></svg>']
          ].map(function (item) {
            return `<button class="${state.tab === item[0] ? "active" : ""}" data-tab="${item[0]}" type="button"><span class="ico">${item[2]}</span>${item[1]}</button>`;
          }).join("")}
        </div></nav>
        ${state.chatOpen ? `<div class="mfs-chat"><header><div><strong>Sanctuary Support</strong><div>Grace · Spiritual Support</div></div><button id="mfs-chat-close" type="button">✕</button></header><div class="mfs-chat-log">${state.chat.map(function (msg) { return `<div class="mfs-bubble ${msg.sender}">${esc(msg.text)}</div>`; }).join("")}</div><form id="mfs-chat-form"><input class="mfs-field" id="mfs-chat-input" value="${esc(state.chatDraft)}" placeholder="Ask Grace anything..." /><button class="mfs-btn-gold" type="submit">Send</button></form></div>` : ""}
        ${overlayView()}
      </div>
    `;
    bind(ROOT);
  }

  window.addEventListener("keydown", function (event) {
    if (state.overlay === "reader" && state.book) {
      if (event.key === "Escape") closeOverlay();
      if (event.key === "ArrowLeft") { state.chapter = Math.max(0, state.chapter - 1); render(); }
      if (event.key === "ArrowRight") { state.chapter = Math.min(state.book.chapters.length - 1, state.chapter + 1); render(); }
    } else if (state.overlay && event.key === "Escape") {
      closeOverlay();
    }
  });

  state.session = loadSession();
  if (state.session) loadMemberState();
  else {
    try {
      var params = new URLSearchParams(window.location.search);
      state.loginEmail = params.get("email") || "";
      state.loginName = params.get("name") || "";
    } catch (e) {}
  }
  render();
})();
