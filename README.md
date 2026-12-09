# Subhash Sanjeewa (`@sansuba`) — GitHub Portfolio Dashboard

Interactive static **GitHub Pages** dashboard highlighting your GitHub profile, organizations, public gists, repositories (what each project does + key architectural highlights), tech stack distribution, activity timeline, and last active code interactions.

## Highlights
- **Last Active Interaction Spotlight**: Surfaces the latest commit/push activity (`life-guide` · commit SHA, message, date, and direct inspector jump) and refreshes from live GitHub public events when available.
- **Interactive Grid & List Dashboard**: Search (`/` shortcut), filter by repository type (`All`, `Original`, `Active Code`, `Starters`, `Forks`), filter by clicking any language segment or push-year bar, and switch between Grid and Compact List views.
- **Slide-Over Project Inspector**: Click any repository card to inspect full highlights, telemetry, latest commit details, root file layout, and one-click `git clone` copy.
- **Hybrid Verified Snapshot + Live GitHub API Sync**: Instant zero-latency rendering even offline or under API rate limits, with automatic live background sync and a manual **Sync Live** button.
- **Dark & Light Themes**: Refined dark obsidian default with persisted light/dark toggle.

## Preview Locally
```bash
cd /home/subhash/sansuba.github.io
python3 -m http.server 8080
# Open http://localhost:8080
```

## Publish to GitHub Pages (`https://sansuba.github.io`)
1. Create a new public repository named **`sansuba.github.io`** on GitHub under your `sansuba` account.
2. Push this folder to the `main` branch:
   ```bash
   cd /home/subhash/sansuba.github.io
   git init -b main
   git add .
   git commit -m "feat: initial interactive GitHub portfolio dashboard"
   git remote add origin https://github.com/sansuba/sansuba.github.io.git
   git push -u origin main
   ```
3. In your GitHub repo go to **Settings → Pages → Build and deployment**, and set **Source** to **GitHub Actions** (or **Deploy from a branch → `main` / `/ (root)`**).
4. Your live dashboard will be available at **`https://sansuba.github.io/`**.
