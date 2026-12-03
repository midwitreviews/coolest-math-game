# Force Station

A browser-based incremental RPG that teaches university physics. You work the jobs on a
run-down space station, and each job's minigames are real physics problems from
[OpenStax University Physics Vol. 1](https://openstax.org/books/university-physics-volume-1/pages/1-introduction).
Your loot raises your Force (F = m × a), and you need Force plus a correct answer to beat
each exam boss.

Status: in development. See `PROGRESS.md`.

## Play locally

Serve the repo root with any static server, then open http://localhost:8000:

```bash
python3 -m http.server 8000
```

## Docs

- `SPEC.md`: what's being built now (3-chapter demo)
- `DESIGN.md`: the full-game vision
- `PROGRESS.md`: milestone status, decisions, known issues
- `CLAUDE.md`: working instructions for Claude Code sessions

Physics content is adapted from OpenStax University Physics Vol. 1, licensed CC BY 4.0.
