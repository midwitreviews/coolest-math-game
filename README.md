# Force Station

A browser-based incremental RPG that teaches university physics. You work the jobs on a
run-down space station, and each job's minigames are real physics problems from
[OpenStax University Physics Vol. 1](https://openstax.org/books/university-physics-volume-1/pages/1-introduction).
Your loot raises your Force (F = m × a), and you need Force plus a correct answer to beat
each exam boss.

Status: the 3-chapter demo (`SPEC.md`) is playable end to end. See `PROGRESS.md`.

## Play locally

No build step and no dependencies. Serve the repo root with any static server, then open
http://localhost:8000:

```bash
python3 -m http.server 8000
```

(Opening `index.html` straight from the file system won't work: browsers block ES modules on `file://`.)

## Play on GitHub Pages

The game is plain static files, so GitHub Pages serves it as-is (`.nojekyll` is included).

1. On GitHub, open the repository's **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
3. Pick branch **main** and folder **/ (root)**, then **Save**.
4. After a minute the page shows the site URL, normally
   `https://<owner>.github.io/<repo>/`.

GitHub Pages on a **private** repository needs a paid GitHub plan (Pro, Team or Enterprise).
On a free plan, make the repository public first or host the files on any other static host.

## How to play

- Start at the **Bar**: take an order, hold **Pour** (Space) or **Trickle** (Shift), and press
  Enter for the next ingredient. The order is in mixed units; the gauge reads mL.
- Plant seeds in **Hydroponics** and work out the minutes to harvest.
- Open **Current Boss** to take the next evaluation. Each correct answer deals your Force as
  damage; wrong answers cost nothing. **Study** opens the Training Manual for that topic.
- Buy gear at **Cargo**, equip it on the paper doll (drag, or click item then slot), drink
  drinks for Accel buffs, eat snacks for permanent Mass.
- Mastery rank 3 in a problem type unlocks an automation module at the Fabricator (Chapter 2).

Progress autosaves to your browser (`localStorage`). **Settings** has export/import and a
hard reset. Press **`** (backtick) or add `?debug=1` to the URL for the debug panel.

## Development

```bash
node --test tests/        # problem-generator and systems tests (no dependencies)
node tests/smoke.mjs      # browser smoke test (needs Playwright; skips if missing)
```

All tunable numbers are in `src/balance.js`.

## Docs

- `SPEC.md`: what's being built now (3-chapter demo)
- `DESIGN.md`: the full-game vision
- `PROGRESS.md`: milestone status, decisions, known issues
- `CLAUDE.md`: working instructions for Claude Code sessions

Physics content is adapted from OpenStax University Physics Vol. 1, licensed CC BY 4.0.
