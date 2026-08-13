"use client";

import { useState } from "react";
import { canPlaceShip, key, shipCells } from "@/game/board";
import { BOARD_SIZE, Board, Coord, Orientation, ShipSpec } from "@/game/types";

const COLUMN_LABELS = Array.from({ length: BOARD_SIZE }, (_, i) =>
  String.fromCharCode(65 + i),
);

interface BoardGridProps {
  board: Board;
  /** Reveal un-hit ship cells (own board, or the enemy board after the game). */
  revealShips: boolean;
  interactive: boolean;
  onCellClick?: (cell: Coord) => void;
  /** Ship being positioned during the placement phase. */
  preview?: { spec: ShipSpec; orientation: Orientation } | null;
  label: string;
}

export function BoardGrid({
  board,
  revealShips,
  interactive,
  onCellClick,
  preview,
  label,
}: BoardGridProps) {
  const [hover, setHover] = useState<Coord | null>(null);

  const shipCellKeys = new Set(
    board.ships.flatMap((ship) => ship.cells.map(key)),
  );
  const sunkCellKeys = new Set(
    board.ships
      .filter((ship) => ship.hits.every(Boolean))
      .flatMap((ship) => ship.cells.map(key)),
  );

  const previewCells =
    preview && hover
      ? shipCells(hover, preview.spec.length, preview.orientation)
      : [];
  const previewValid =
    preview && hover
      ? canPlaceShip(board, hover, preview.spec.length, preview.orientation)
      : false;
  const previewKeys = new Set(previewCells.map(key));

  return (
    <section aria-label={label} className="select-none">
      <div className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-300">
        {label}
      </div>
      <div className="inline-block rounded-lg bg-slate-900/60 p-2 ring-1 ring-slate-700">
        <div className="grid grid-cols-[1.25rem_repeat(10,minmax(0,1fr))] gap-[2px]">
          <div />
          {COLUMN_LABELS.map((c) => (
            <div
              key={c}
              className="text-center text-[10px] font-medium text-slate-400"
            >
              {c}
            </div>
          ))}
          {Array.from({ length: BOARD_SIZE }, (_, row) => (
            <Row
              key={row}
              row={row}
              board={board}
              revealShips={revealShips}
              interactive={interactive}
              onCellClick={onCellClick}
              shipCellKeys={shipCellKeys}
              sunkCellKeys={sunkCellKeys}
              previewKeys={previewKeys}
              previewValid={previewValid}
              setHover={setHover}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

interface RowProps {
  row: number;
  board: Board;
  revealShips: boolean;
  interactive: boolean;
  onCellClick?: (cell: Coord) => void;
  shipCellKeys: Set<string>;
  sunkCellKeys: Set<string>;
  previewKeys: Set<string>;
  previewValid: boolean;
  setHover: (cell: Coord | null) => void;
}

function Row({
  row,
  board,
  revealShips,
  interactive,
  onCellClick,
  shipCellKeys,
  sunkCellKeys,
  previewKeys,
  previewValid,
  setHover,
}: RowProps) {
  return (
    <>
      <div className="flex items-center justify-center text-[10px] font-medium text-slate-400">
        {row + 1}
      </div>
      {Array.from({ length: BOARD_SIZE }, (_, col) => {
        const cell = { row, col };
        const k = key(cell);
        const shot = board.shots[row][col];
        const isShip = shipCellKeys.has(k);
        const inPreview = previewKeys.has(k);

        let tone = "bg-slate-800 hover:bg-slate-700";
        let content = "";
        if (shot === "hit") {
          tone = sunkCellKeys.has(k) ? "bg-rose-800" : "bg-rose-600";
          content = "✕";
        } else if (shot === "miss") {
          tone = "bg-slate-700/60";
          content = "•";
        } else if (inPreview) {
          tone = previewValid ? "bg-emerald-500/70" : "bg-rose-500/60";
        } else if (isShip && revealShips) {
          tone = "bg-slate-400";
        }

        const disabled = !interactive || shot !== null;
        const coordName = `${String.fromCharCode(65 + col)}${row + 1}`;

        return (
          <button
            key={k}
            type="button"
            aria-label={coordName}
            disabled={disabled}
            onMouseEnter={() => setHover(cell)}
            onMouseLeave={() => setHover(null)}
            onClick={() => onCellClick?.(cell)}
            className={`flex h-7 w-7 items-center justify-center rounded-[3px] text-xs font-bold text-white transition-colors sm:h-8 sm:w-8 ${tone} ${
              disabled ? "cursor-default" : "cursor-pointer"
            }`}
          >
            {content}
          </button>
        );
      })}
    </>
  );
}
