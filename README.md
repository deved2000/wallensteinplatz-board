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
1. Open `config.js` and replace `PASTE_YOUR_OPENWEATHER_KEY_HERE` with your key.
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
- **CORS:** if Wiener Linien blocks direct browser requests, the page automatically falls back to the
  public proxies in `CORS_PROXIES`. Check the browser console (F12) to see which one is used.
- **API key visibility:** anything in `config.js` is public on GitHub Pages.
- Data: Wiener Linien (CC BY 4.0), OpenWeather.
