(() => {
  "use strict";
  const C = window.BOARD_CONFIG;
  const TZ = "Europe/Vienna";
  const $ = (id) => document.getElementById(id);

  // Margins for curved screen edges (from config.js)
  document.documentElement.style.setProperty("--edge-top", (Number(C.EDGE_TOP_PX) || 0) + "px");
  document.documentElement.style.setProperty("--edge-bottom", (Number(C.EDGE_BOTTOM_PX) || 0) + "px");

  // ------------------------------------------------------------------
  //  Clock
  // ------------------------------------------------------------------
  function tickClock() {
    const now = new Date();
    $("clock").textContent = now.toLocaleTimeString("de-AT", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
    $("date").textContent = now.toLocaleDateString("de-AT", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" });
  }

  // ------------------------------------------------------------------
  //  Fetch helper with CORS-proxy fallback
  // ------------------------------------------------------------------
  let workingProxy = null; // remembers which route worked last time
  let lastRoute = "";      // shown in the status line

  async function fetchJSON(url, useProxies) {
    // With a proxy configured, use only the proxy: Wiener Linien blocks
    // direct browser requests anyway, and trying them first only costs time.
    const proxies = useProxies ? (C.CORS_PROXIES || []).filter((p) => p && !p.includes("YOUR-")) : [];
    const routes = proxies.length ? [...proxies] : [null];
    if (workingProxy !== null && routes.includes(workingProxy)) {
      routes.splice(routes.indexOf(workingProxy), 1);
      routes.unshift(workingProxy);
    }
    let lastErr;
    const errors = [];
    for (const proxy of routes) {
      const target = proxy ? proxy.replace("{URL}", encodeURIComponent(url)) : url;
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 15000);   // 15 s timeout
        let res;
        try { res = await fetch(target, { cache: "no-store", signal: ctrl.signal }); }
        finally { clearTimeout(timer); }
        if (!res.ok) {
          let detail = "";
          try { detail = (await res.json()).error || ""; } catch (_) {}
          throw new Error("HTTP " + res.status + (detail ? " (" + detail + ")" : ""));
        }
        const json = await res.json();
        if (useProxies) workingProxy = proxy;
        lastRoute = proxy ? new URL(target).hostname : "direkt";
        return json;
      } catch (e) {
        lastErr = e.name === "AbortError" ? new Error("Zeitüberschreitung") : e;
        const label = proxy ? (() => { try { return new URL(proxy.replace("{URL}", "")).hostname.split(".")[0]; } catch { return "proxy"; } })() : "direkt";
        errors.push(label + ": " + lastErr.message);
        console.warn("Route fehlgeschlagen:", proxy || "direkt", lastErr.message);
      }
    }
    throw new Error(errors.join(" · ") || (lastErr && lastErr.message) || "unbekannt");
  }

  // ------------------------------------------------------------------
  //  Wiener Linien
  // ------------------------------------------------------------------
  let departures = [];        // [{line, towards, type, realtime, times:[Date]}]
  let lastTransitOk = 0;
  let lastTransitError = "";

  function isBus(type, name) {
    return /bus/i.test(type || "") || /[A-Z]$/.test(name);
  }

  function parseMonitor(json) {
    const rows = new Map();
    const allowed = (C.LINES || []).map(String);

    for (const mon of json?.data?.monitors || []) {
      for (const line of mon.lines || []) {
        const name = String(line.name);
        if (allowed.length && !allowed.includes(name)) continue;

        const key = name + "|" + line.towards;
        const row = rows.get(key) || {
          line: name,
          towards: tidy(line.towards),
          type: line.type,
          realtime: line.realtimeSupported !== false,
          times: []
        };
        for (const d of line.departures?.departure || []) {
          const t = d.departureTime?.timeReal || d.departureTime?.timePlanned;
          if (t) row.times.push(new Date(t));
          else if (typeof d.departureTime?.countdown === "number")
            row.times.push(new Date(Date.now() + d.departureTime.countdown * 60000 + 30000));
        }
        rows.set(key, row);
      }
    }

    return [...rows.values()]
      .map((r) => ({ ...r, times: r.times.sort((a, b) => a - b) }))
      .sort((a, b) =>
        a.line.localeCompare(b.line, "de", { numeric: true }) ||
        a.towards.localeCompare(b.towards, "de"));
  }

  // WL sends directions in CAPS, e.g. "WESTBAHNHOF S U" → "Westbahnhof S U"
  function tidy(s) {
    if (!s) return "";
    s = s.trim();
    if (s !== s.toUpperCase()) return s;
    return s.toLowerCase().replace(/(^|[\s\-\/.(])([\p{L}])/gu, (m, p, c) => p + c.toUpperCase())
      .replace(/\b(S|U|S\+U)\b/gi, (m) => m.toUpperCase());
  }

  async function loadTransit() {
    if (nightActive) return;          // no polling while the screen is black
    try {
      const json = await fetchJSON(C.WIENERLINIEN_URL, true);
      if (json?.message?.value && json.message.messageCode !== 1)
        throw new Error(json.message.value);
      departures = parseMonitor(json);
      lastTransitOk = Date.now();
      lastTransitError = "";
      renderTransit();
    } catch (e) {
      console.error("Wiener Linien:", e);
      lastTransitError = e.message || String(e);
      renderTransit();
    }
  }

  function renderTransit() {
    const tbody = $("departures");
    const now = Date.now();
    const n = C.DEPARTURES_PER_ROW || 3;

    if (!departures.length) {
      tbody.innerHTML = `<tr><td colspan="${2 + n}" class="empty">Keine Abfahrten</td></tr>`;
    } else {
      tbody.innerHTML = departures.map((r) => {
        const mins = r.times
          .map((t) => (t - now) / 60000)
          .filter((m) => m > -0.5)               // small grace for "just leaving"
          .map((m) => Math.max(0, Math.floor(m)))
          .slice(0, n);
        const cells = [];
        for (let i = 0; i < n; i++) {
          const m = mins[i];
          const cls = ["m", i === 0 ? "first" : "later", m === 0 ? "now" : ""].join(" ");
          cells.push(`<td class="${cls}">${m === undefined ? "" : m === 0 ? "●" : m}</td>`);
        }
        const bus = isBus(r.type, r.line) ? " bus" : "";
        return `<tr class="${r.realtime ? "" : "realtime-off"}">
          <td><span class="badge${bus}">${esc(r.line)}</span></td>
          <td class="dir">${esc(r.towards)}</td>
          ${cells.join("")}
        </tr>`;
      }).join("");
    }

    // status line
    const age = Math.round((now - lastTransitOk) / 1000);
    if (!lastTransitOk) {
      if (lastTransitError) setStatus("transit-status", "Keine Verbindung – " + lastTransitError, "err");
      return;
    }
    if (age > C.TRANSIT_REFRESH_SECONDS * 4)
      setStatus("transit-status",
        `Daten veraltet (${Math.round(age / 60)} min)` + (lastTransitError ? " – " + lastTransitError : ""), "warn");
    else
    {
      setStatus("transit-status", "Live · " + new Date(lastTransitOk)
        .toLocaleTimeString("de-AT", { timeZone: TZ, hour: "2-digit", minute: "2-digit", second: "2-digit" }));
      $("transit-status").title = lastRoute ? "über " + lastRoute : "";   // route on hover/long-press only
    }
  }

  // ------------------------------------------------------------------
  //  OpenWeather
  // ------------------------------------------------------------------
  const KEY_STORE = "owm_api_key";

  function storage(op, val) {
    try {
      if (op === "get") return localStorage.getItem(KEY_STORE) || "";
      if (op === "set") localStorage.setItem(KEY_STORE, val);
      if (op === "del") localStorage.removeItem(KEY_STORE);
    } catch (_) { return ""; }
  }

  function getApiKey() {
    if (location.search.includes("resetkey")) {
      storage("del");
      history.replaceState(null, "", location.pathname);
    }
    return (C.OPENWEATHER_API_KEY || "").trim() || storage("get");
  }

  function showKeyForm(message) {
    const box = $("key-form");
    box.hidden = false;
    $("key-msg").textContent = message || "OpenWeather API-Key eingeben (wird nur auf diesem Gerät gespeichert):";
    $("key-save").onclick = () => {
      const k = $("key-input").value.trim();
      if (!k) return;
      storage("set", k);
      $("key-input").value = "";
      box.hidden = true;
      loadWeather();
    };
  }

  async function loadWeather() {
    if (nightActive) return;
    const key = getApiKey();
    if (!key) { showKeyForm(); return; }
    try {
      const url = C.OPENWEATHER_URL.replace("{KEY}", encodeURIComponent(key));
      const res = await fetch(url, { cache: "no-store" });
      if (res.status === 401) {
        storage("del");
        showKeyForm("Key ungültig (oder noch nicht aktiv – neue Keys brauchen bis zu 2 h). Bitte erneut eingeben:");
        return;
      }
      if (!res.ok) throw new Error("HTTP " + res.status);
      const w = await res.json();
      const desc = w.weather?.[0]?.description || "";
      $("w-desc").textContent = desc.charAt(0).toUpperCase() + desc.slice(1);
      $("w-temp").textContent = `${Math.round(w.main.temp)}\u00a0°C`;
      $("w-feels").textContent = `Gefühlt ${Math.round(w.main.feels_like)}\u00a0°C`;
      $("w-hum").textContent = `${w.main.humidity} %`;
      $("w-wind").textContent = `${(w.wind.speed * 3.6).toFixed(1)} km/h`; // m/s → km/h
      $("w-cloud").textContent = `${w.clouds?.all ?? 0} %`;
      const icon = w.weather?.[0]?.icon;
      if (icon) $("w-icon").src = `https://openweathermap.org/img/wn/${icon}@4x.png`;
      setStatus("weather-status", "");
    } catch (e) {
      console.error("OpenWeather:", e);
      setStatus("weather-status", "Wetter nicht verfügbar – " + e.message, "err");
    }
  }

  // ------------------------------------------------------------------
  //  Helpers
  // ------------------------------------------------------------------
  function setStatus(id, text, level) {
    const el = $(id);
    el.textContent = text;
    el.className = "status" + (id === "weather-status" ? " right" : "") + (level ? " " + level : "");
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  // Keep the tablet screen on (Chrome/Android, Safari 16.4+; needs HTTPS)
  let wakeLock = null;
  async function keepAwake() {
    try {
      if ("wakeLock" in navigator && document.visibilityState === "visible")
        wakeLock = await navigator.wakeLock.request("screen");
    } catch (_) { /* not supported – ignore */ }
  }

  // ------------------------------------------------------------------
  //  Start
  // ------------------------------------------------------------------
  // ------------------------------------------------------------------
  //  Night mode (black screen from NIGHT_START to NIGHT_END, Vienna time)
  // ------------------------------------------------------------------
  let nightActive = false;
  let wakeUntil = 0;

  function toMinutes(hhmm) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || "").trim());
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
  }

  function viennaMinutesNow() {
    const parts = new Intl.DateTimeFormat("de-AT", {
      timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23"
    }).formatToParts(new Date());
    const get = (t) => Number(parts.find((p) => p.type === t).value);
    return get("hour") * 60 + get("minute");
  }

  function inNightWindow() {
    const start = toMinutes(C.NIGHT_START), end = toMinutes(C.NIGHT_END);
    if (start === null || end === null || start === end) return false;
    const now = viennaMinutesNow();
    return start > end ? (now >= start || now < end)   // e.g. 22:00–06:00 (over midnight)
                       : (now >= start && now < end);  // e.g. 01:00–05:00
  }

  function updateNight() {
    const shouldBeDark = inNightWindow() && Date.now() >= wakeUntil;
    if (shouldBeDark === nightActive) return;
    nightActive = shouldBeDark;
    $("night").classList.toggle("on", nightActive);
    if (!nightActive) { loadTransit(); loadWeather(); }   // fresh data right when it lights up
  }

  function wakeForAWhile() {
    if (!inNightWindow()) return;
    wakeUntil = Date.now() + (Number(C.NIGHT_TAP_WAKE_SECONDS) || 60) * 1000;
    updateNight();
  }

  updateNight();                     // before the first data load
  setInterval(updateNight, 5000);

  tickClock();
  setInterval(tickClock, 1000);

  loadTransit();
  setInterval(loadTransit, C.TRANSIT_REFRESH_SECONDS * 1000);
  setInterval(renderTransit, 5000);   // countdowns tick between fetches

  loadWeather();
  setInterval(loadWeather, C.WEATHER_REFRESH_SECONDS * 1000);

  // Burn-in protection: glide the whole board to a new random offset
  // every few minutes, so no pixel shows the exact same thing forever.
  function shiftBoard() {
    const max = Number(C.BURNIN_SHIFT_PX) || 0;
    const el = document.getElementById("shift");
    if (!el || max <= 0) return;
    const rnd = () => Math.round((Math.random() * 2 - 1) * max);
    el.style.transform = `translate(${rnd()}px, ${rnd()}px)`;
  }
  if ((Number(C.BURNIN_SHIFT_PX) || 0) > 0) {
    shiftBoard();
    setInterval(shiftBoard, (C.BURNIN_SHIFT_MINUTES || 2) * 60 * 1000);
  }

  keepAwake();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") { keepAwake(); loadTransit(); loadWeather(); }
  });
  // Tap anywhere → real fullscreen (hides Firefox's address bar and the
  // Android system bars). Browsers only allow this after a tap, not on load.
  document.addEventListener("click", (e) => {
    keepAwake();
    wakeForAWhile();   // at night: show the board for NIGHT_TAP_WAKE_SECONDS (each tap restarts it)
    if (e.target.closest && e.target.closest("#key-form")) return; // don't interfere with key input
    const el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen) {
      el.requestFullscreen({ navigationUI: "hide" }).catch(() => {});
    }
  });

  // Periodic full reload – but NOT while in fullscreen, because a reload
  // would drop fullscreen again (it can only be re-entered with a tap).
  // Data and code still refresh on their own without a reload.
  if (C.FULL_RELOAD_HOURS > 0) {
    const reloadMs = C.FULL_RELOAD_HOURS * 3600 * 1000;
    const tryReload = () => {
      if (document.fullscreenElement) setTimeout(tryReload, reloadMs);
      else location.reload();
    };
    setTimeout(tryReload, reloadMs);
  }
})();
