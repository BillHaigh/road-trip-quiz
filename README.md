# Road Trip Quiz (Offline PWA for iPhone & Android)

An offline-first 1 & 2 player car-journey quiz game bundled with **7,785 curated UK + Global trivia questions** across 12 categories and 3 difficulty levels.

## Quick Local Run

```powershell
npm install
npm run dev
```

## Production Offline Build

```powershell
npm run build
npm run preview
```

This outputs a self-contained static `dist/` folder with a Workbox Service Worker (`sw.js`), Web App Manifest (`manifest.webmanifest`), iOS/Android icons, and `data/questions.json` precached for 100% offline use.

## Easiest Free Hosting (60 Seconds — No Account Lock-in)

Because the built `dist/` folder uses relative asset paths (`base: './'`), you can host it anywhere for free:

1. **Cloudflare Pages / Netlify Drop (Fastest — Drag & Drop):**
   - Go to `https://app.netlify.com/drop` or Cloudflare Pages (*Create Project → Direct Upload*).
   - Drag and drop the `dist` folder (`C:\Users\willi\.gemini\antigravity\scratch\road-trip-quiz\dist`).
   - You immediately get an `https://...` URL you can open on your phone.
2. **GitHub Pages:**
   - Push this folder to a GitHub repository and publish the `dist/` folder via GitHub Pages.

## Installing on Your Phone Before Driving Through France

1. **Connect your phone to home Wi-Fi** and open your hosted `https://...` URL once:
   - **iPhone (Safari):** Tap **Share** (square with upward arrow) → **Add to Home Screen**.
   - **Android (Chrome):** Tap **⋮ Menu** → **Install app** (or **Add to Home screen**).
2. Launch the app from your Home Screen once while still on Wi-Fi and check the top bar says **"Offline Ready · 7,785 Qs"**.
3. Toggle **Airplane Mode** on to test — the entire app, question bank, seen-question memory, and Road Trip Scoreboard now work 100% offline!
