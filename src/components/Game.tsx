"use client";

import { BoardGrid } from "./BoardGrid";
import { FleetStatus } from "./FleetStatus";
import { useGame } from "@/game/useGame";

export default function Game() {
  const {
    state,
    orientation,
    setOrientation,
    nextShip,
    placePlayerShip,
    randomisePlayerShips,
    resetPlacement,
    fireAtComputer,
    newGame,
  } = useGame();

  if (!state) {
    return (
      <main className="flex min-h-screen items-center justify-center text-slate-400">
        Loading…
      </main>
    );
  }

  const { phase, playerBoard, computerBoard, turn, winner, log } = state;

  const status =
    phase === "placement"
      ? nextShip
        ? `Place your ${nextShip.name} (${nextShip.length} cells)`
        : "Fleet ready"
      : phase === "gameOver"
        ? winner === "human"
          ? "You win! 🎉"
          : "The computer wins."
        : turn === "human"
          ? "Your turn — fire at the enemy waters"
          : "Computer is taking aim…";

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100">
      <div className="mx-auto max-w-5xl">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Battleship</h1>
            <p className="text-sm text-slate-400">You vs. the computer</p>
          </div>
          <button
            type="button"
            onClick={newGame}
            className="rounded-md bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-900 transition-colors hover:bg-white"
          >
            New game
          </button>
        </header>

        <div
          role="status"
          className="mb-6 rounded-lg bg-slate-900 px-4 py-3 text-sm font-medium ring-1 ring-slate-700"
        >
          {status}
        </div>

        {phase === "placement" && (
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() =>
                setOrientation(
                  orientation === "horizontal" ? "vertical" : "horizontal",
                )
              }
              className="rounded-md bg-slate-800 px-3 py-2 text-sm font-medium ring-1 ring-slate-700 transition-colors hover:bg-slate-700"
            >
              Orientation: {orientation}
            </button>
            <button
              type="button"
              onClick={randomisePlayerShips}
              className="rounded-md bg-slate-800 px-3 py-2 text-sm font-medium ring-1 ring-slate-700 transition-colors hover:bg-slate-700"
            >
              Random placement
            </button>
            <button
              type="button"
              onClick={resetPlacement}
              className="rounded-md bg-slate-800 px-3 py-2 text-sm font-medium ring-1 ring-slate-700 transition-colors hover:bg-slate-700"
            >
              Clear board
            </button>
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-[auto_auto_1fr]">
          <BoardGrid
            label="Your fleet"
            board={playerBoard}
            revealShips
            interactive={phase === "placement"}
            onCellClick={placePlayerShip}
            preview={
              phase === "placement" && nextShip
                ? { spec: nextShip, orientation }
                : null
            }
          />
          <BoardGrid
            label="Enemy waters"
            board={computerBoard}
            revealShips={phase === "gameOver"}
            interactive={phase === "playing" && turn === "human"}
            onCellClick={fireAtComputer}
          />
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <FleetStatus board={playerBoard} title="Your ships" />
              <FleetStatus board={computerBoard} title="Enemy ships" />
            </div>
            <div className="rounded-lg bg-slate-900/60 p-3 ring-1 ring-slate-700">
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                Battle log
              </h3>
              <ul className="max-h-48 space-y-1 overflow-y-auto text-sm text-slate-300">
                {log.length === 0 && (
                  <li className="text-slate-500">No shots fired yet.</li>
                )}
                {log.map((entry, i) => (
                  <li key={`${i}-${entry}`}>{entry}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
