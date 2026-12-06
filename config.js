// =====================================================================
//  CONFIG – this is the only file you need to edit
// =====================================================================
window.BOARD_CONFIG = {

  // ---------- OpenWeather ----------
  // Leave this EMPTY. Don't commit your key.
  // When you open the page and no key is set, the weather card shows an input field.
  // Enter the key there once; it is saved only in that device's browser.
  // (To change it later, open the page with  ?resetkey  at the end of the URL.)
  OPENWEATHER_API_KEY: "",

  // Full request URL. {KEY} is replaced with the key above.
  // Vienna coordinates, metric units, German descriptions.
  OPENWEATHER_URL:
    "https://api.openweathermap.org/data/2.5/weather?lat=48.2082&lon=16.3738&units=metric&lang=de&appid={KEY}",

  WEATHER_REFRESH_SECONDS: 600,   // every 10 min (free tier is plenty)

  // ---------- Wiener Linien ----------
  // stopId 350 = Wallensteinplatz. aArea=1 pulls ALL platforms of the
  // station (tram 5, 12, bus 5A, 5B) in a single request.
  // You can add more stops: "...monitor?stopId=350&stopId=XXXX&aArea=1"
  WIENERLINIEN_URL:
    "https://www.wienerlinien.at/ogd_realtime/monitor?stopId=350&aArea=1",

  // Only show these lines (empty array [] = show everything incl. night buses)
  LINES: ["5", "5A", "5B", "12"],

  // How many upcoming departures per line/direction
  DEPARTURES_PER_ROW: 3,

  TRANSIT_REFRESH_SECONDS: 30,    // Wiener Linien asks for ≥15 s

  // Wiener Linien blocks direct browser requests (CORS), so requests go
  // through your own Cloudflare Worker (see worker/worker.js + README).
  // Replace YOUR-WORKER-NAME.YOUR-SUBDOMAIN with your worker's address.
  // {URL} = the url-encoded Wiener Linien URL.
  CORS_PROXIES: [
    "https://wl-proxy.technik-cloudflare-503.workers.dev/?url={URL}"
  ],

  // Burn-in protection (OLED screens): move the whole board by a few
  // pixels every few minutes. Set BURNIN_SHIFT_PX to 0 to switch it off.
  // Night mode: screen goes fully black in this window (Vienna time).
  // On AMOLED (Galaxy S10) black pixels are off → like a switched-off screen.
  // A tap shows the board for NIGHT_TAP_WAKE_SECONDS. No data is fetched at night.
  // Set NIGHT_START to "" to disable night mode.
  NIGHT_START: "22:00",
  NIGHT_END: "06:00",
  NIGHT_TAP_WAKE_SECONDS: 60,

  // Extra margin for curved screen edges (Galaxy S10 in landscape: the
  // curve is at the top and bottom). Android: 32 px ≈ 0.5 cm.
  EDGE_TOP_PX: 32,
  EDGE_BOTTOM_PX: 0,

  // Night mode: screen turns black (AMOLED black = pixels off).
  // A tap shows the board for NIGHT_WAKE_SECONDS. No data is fetched while dark.
  // Set NIGHT_START to "" to switch night mode off.
  NIGHT_START: "22:00",
  NIGHT_END: "06:00",
  NIGHT_WAKE_SECONDS: 60,

  BURNIN_SHIFT_PX: 8,
  BURNIN_SHIFT_MINUTES: 2,

  // Reload the entire page every N hours (keeps a 24/7 tablet fresh)
  FULL_RELOAD_HOURS: 6
};
