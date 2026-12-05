# Wallensteinplatz Board

Live departure board (Wiener Linien) + Vienna weather (OpenWeather) for a tablet at the door.
Plain HTML/CSS/JS, no build step – runs on GitHub Pages.

## Files
| File | What |
|---|---|
| `config.js` | **All settings: OpenWeather key, URLs, lines, refresh rates** |
| `index.html` | Layout |
| `style.css` | Look (auto dark mode, portrait/landscape) |
| `app.js` | Fetching + rendering logic |

## Setup
1. **Don't put your OpenWeather key in the code.** The page asks for it once on each device.
   To reset it, add `?resetkey` to the URL.
1b. **Proxy for Wiener Linien (one-time setup, free):** deploy `worker/worker.js` as a Cloudflare Worker
   (dash.cloudflare.com → Workers & Pages → Create → Hello World → Edit code → paste → Deploy),
   then put its `https://….workers.dev` address into `CORS_PROXIES` in `config.js`.
2. Push to GitHub:
   ```bash
   git init
   git add .
   git commit -m "Wallensteinplatz board"
   git branch -M main
   git remote add origin https://github.com/<you>/<repo>.git
   git push -u origin main
   ```
3. On GitHub: **Settings → Pages → Source: Deploy from a branch → `main` / `(root)`** → Save.
4. After about a minute it's live at `https://<you>.github.io/<repo>/`.

## Test locally
Run `python3 -m http.server 8000` in this folder, then open http://localhost:8000.

## Tablet tips
- **Android/Chrome:** Menu → "Add to Home screen". Open it from there to get full screen.
- **iPad/Safari:** Share → "Add to Home Screen".
- The page asks the browser to keep the screen on (Wake Lock). If the screen still turns off, set the
  auto-lock in the tablet settings to "never" while it's charging.
- The page reloads itself every 6 hours (`FULL_RELOAD_HOURS`).

## Notes
- **Stop ID:** `stopId=350&aArea=1` = all platforms at Wallensteinplatz. To add or change stops, look up the
  StopID in https://www.wienerlinien.at/ogd_realtime/doku/ogd/wienerlinien-ogd-haltepunkte.csv
- **CORS:** Wiener Linien doesn't allow direct browser requests, so the page goes through your own worker.
  Public proxies such as corsproxy.io only work for development on localhost.
- **API key visibility:** anything in `config.js` is public on GitHub Pages, so the OpenWeather key is stored only on the device.
- Data: Wiener Linien (CC BY 4.0), OpenWeather.
