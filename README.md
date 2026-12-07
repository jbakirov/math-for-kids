# Math Steps

Minimal arithmetic practice for elementary school. A static web app with no build step and no dependencies.
It works offline and installs to an iPhone or Android home screen.

## Features
- **22 levels** in 6 groups: adding and taking away, bigger numbers, times and divide, challenge, and two
  *Next level* groups (numbers to 1000, times tables to 12, big × small, big ÷ small, doubles and halves,
  order of operations, fractions of a number, number patterns and story problems).
  Questions also get harder during each 10-question round.
- **A lesson for every level.** It explains the idea, shows worked examples (tap to see the steps) and gives a tip.
  The lesson opens the first time a level is played, from the **📖 Lesson** button on each level,
  and from **Review the lesson** on the results screen when a round wasn't perfect.
- **Practice** mode (no clock) and **Timed** mode (beat the clock, ×1.5 points plus a bonus for time left).
- **Record** mode: answer as many questions as possible in 60 seconds. Each level has its own record,
  which is shown on the level list. Beating it earns the level's full points.
- To unlock the next level, get **all 10** questions right. Getting 8 or more right still earns points.
- **Light, dark or automatic** theme, set on the progress screen.
- **Points with diminishing repeats.** The first pass of a level gives full points. Later passes give 60%, 40%,
  then 25%. After 3 perfect rounds a level is *mastered* and gives 10%. Harder levels have a higher base value
  (10, 15, 20 … 70).
- **Daily tracking.** A day counts as done when the daily goal (1, 3 or 5 passed rounds) is met.
  The app shows a calendar, the current streak and the best streak.
- **Day history.** Tap any day in the calendar to see every round played that day: the level, the mode,
  the score, the points earned, new records and unlocks.
- Progress is stored on the device (`localStorage`). Use **Progress → Save backup** to export it to a file
  (on iPhone: Save to Files or iCloud Drive). Use **Restore** to load it after reinstalling the app or on a new phone.
- **Automatic sync (optional).** In Progress → Automatic sync, paste a GitHub token that has only the `gist` scope
  ([create one](https://github.com/settings/tokens/new?scopes=gist&description=Math%20Steps%20sync)). After every round,
  progress is saved to a secret Gist named `math-steps-progress.json`. To restore on a new install, paste the token again.
  The token is kept only on the device and is never included in backups. If two devices disagree, the newer copy wins.
- If nothing has been saved for 3 days, the results screen shows a one-tap **Back up** reminder.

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
For each release, change the number in `version.js` (for example `'6'` → `'7'`), then commit and push.
Installed apps compare their version with the server's copy when opened. If the server has a newer one, they show
a **New version is ready** banner and an **Update app** button in Progress. Updating doesn't touch progress.
