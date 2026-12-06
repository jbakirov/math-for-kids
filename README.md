# Math Steps

Minimal arithmetic practice for elementary school. A static web app with no build step and no dependencies.
It works offline and installs to an iPhone or Android home screen.

## Features
- **13 levels** in 4 groups: adding and taking away, bigger numbers, times and divide, and challenge.
  Questions also get harder during each 10-question round.
- **Practice** mode (no clock) and **Timed** mode (beat the clock, ×1.5 points plus a bonus for time left).
- To unlock the next level, get **8/10** in the current one.
- **Points with diminishing repeats.** The first pass of a level gives full points. Later passes give 60%, 40%,
  then 25%. After 3 perfect rounds a level is *mastered* and gives 10%. Harder levels have a higher base value
  (10, 15, 20 … 70).
- **Daily tracking.** A day counts as done when the daily goal (1, 3 or 5 passed rounds) is met.
  The app shows a calendar, the current streak and the best streak.
- Progress is stored on the device (`localStorage`).

## Run locally
```sh
python3 -m http.server 8000
# open http://localhost:8000  (phone on the same Wi-Fi: http://<your-mac-ip>:8000)
```

## Publish with GitHub Pages
```sh
git init && git add . && git commit -m "Math Steps"
gh repo create math-for-kids --public --source=. --push
gh api repos/{owner}/math-for-kids/pages -X POST -f "source[branch]=main" -f "source[path]=/"
```
The app will be at `https://<your-username>.github.io/math-for-kids/`.

## Install on iPhone
1. Open the URL in **Safari**.
2. Tap **Share**, then **Add to Home Screen**.
3. Open the app from the home screen. It runs full screen and works offline.

Progress saved in the home-screen app is kept separately from the Safari tab, so always use the home-screen icon.

## Updating
After you change any file, bump `VERSION` in `sw.js` so installed phones load the new version.
