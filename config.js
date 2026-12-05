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

  // If the browser blocks the request (CORS), the page retries through
  // these proxies in order. {URL} = the url-encoded target URL.
  // Set to [] if direct access works for you.
  CORS_PROXIES: [
    "https://corsproxy.io/?url={URL}",
    "https://api.allorigins.win/raw?url={URL}"
  ],

  // Reload the entire page every N hours (keeps a 24/7 tablet fresh)
  FULL_RELOAD_HOURS: 6
};
