# battleship-ai

Battleship game built with Devin for the Cognition interview exercise.

A browser-based Battleship game: one human player against a computer opponent.
Everything runs in the browser — there is no backend, database, or login.

## Stack

- **Next.js 15 (App Router) + React 19 + TypeScript** — the page is statically
  rendered and the game itself is a client component, so it deploys anywhere
  that serves a Next.js app (e.g. Vercel) with no server-side state.
- **Tailwind CSS** for styling.
- **Vitest** for unit tests of the game rules and the computer opponent.

## Structure

| Path | Purpose |
| --- | --- |
| `src/game/types.ts` | Board size, ship definitions, shared types |
| `src/game/board.ts` | Pure rules: placement validation, firing, sinking, win detection |
| `src/game/ai.ts` | Computer opponent: hunt mode and adjacent-cell targeting |
| `src/game/useGame.ts` | React hook holding game state and turn order |
| `src/components/` | Board grid, fleet status, and the game screen |

The rules are pure functions with no React in them, which is why they can be
tested directly and why the UI can stay simple.

## Computer opponent

1. **Hunt** — fires at a random unshot cell on a checkerboard pattern. Because
   the shortest ship is two cells long, it must touch one of those cells, so
   this finds ships in roughly half the shots of pure random firing.
2. **Target** — after a hit, it queues the four adjacent cells. Once two hits
   line up it only extends along that line until the ship sinks.

## Commands

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # game rules + AI tests
npm run lint
npm run build
```
