import {
  BOARD_SIZE,
  Board,
  Coord,
  Orientation,
  Ship,
  ShipSpec,
  SHIP_SPECS,
  ShotResult,
} from "./types";

export function createEmptyBoard(): Board {
  return {
    ships: [],
    shots: Array.from({ length: BOARD_SIZE }, () =>
      Array.from({ length: BOARD_SIZE }, () => null),
    ),
  };
}

export function inBounds({ row, col }: Coord): boolean {
  return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE;
}

export function shipCells(
  start: Coord,
  length: number,
  orientation: Orientation,
): Coord[] {
  return Array.from({ length }, (_, i) =>
    orientation === "horizontal"
      ? { row: start.row, col: start.col + i }
      : { row: start.row + i, col: start.col },
  );
}

export function occupiedCells(board: Board): Set<string> {
  const set = new Set<string>();
  for (const ship of board.ships) {
    for (const cell of ship.cells) set.add(key(cell));
  }
  return set;
}

export function key({ row, col }: Coord): string {
  return `${row},${col}`;
}

export function canPlaceShip(
  board: Board,
  start: Coord,
  length: number,
  orientation: Orientation,
): boolean {
  const cells = shipCells(start, length, orientation);
  if (!cells.every(inBounds)) return false;
  const occupied = occupiedCells(board);
  return cells.every((cell) => !occupied.has(key(cell)));
}

export function placeShip(
  board: Board,
  spec: ShipSpec,
  start: Coord,
  orientation: Orientation,
): Board {
  if (!canPlaceShip(board, start, spec.length, orientation)) {
    throw new Error(`Cannot place ${spec.name} at ${key(start)}`);
  }
  const ship: Ship = {
    ...spec,
    cells: shipCells(start, spec.length, orientation),
    hits: Array.from({ length: spec.length }, () => false),
  };
  return { ...board, ships: [...board.ships, ship] };
}

export function randomBoard(
  random: () => number = Math.random,
  specs: readonly ShipSpec[] = SHIP_SPECS,
): Board {
  let board = createEmptyBoard();
  for (const spec of specs) {
    for (;;) {
      const orientation: Orientation =
        random() < 0.5 ? "horizontal" : "vertical";
      const start: Coord = {
        row: Math.floor(random() * BOARD_SIZE),
        col: Math.floor(random() * BOARD_SIZE),
      };
      if (canPlaceShip(board, start, spec.length, orientation)) {
        board = placeShip(board, spec, start, orientation);
        break;
      }
    }
  }
  return board;
}

export function isShipSunk(ship: Ship): boolean {
  return ship.hits.every(Boolean);
}

export function alreadyShot(board: Board, { row, col }: Coord): boolean {
  return board.shots[row][col] !== null;
}

/** Fires at `target` on `board`; returns the updated board and the outcome. */
export function receiveAttack(
  board: Board,
  target: Coord,
): { board: Board; result: ShotResult } {
  if (alreadyShot(board, target)) {
    throw new Error(`Cell ${key(target)} has already been attacked`);
  }

  let sunk: Ship | null = null;
  const ships = board.ships.map((ship) => {
    const index = ship.cells.findIndex(
      (cell) => cell.row === target.row && cell.col === target.col,
    );
    if (index === -1) return ship;
    const hits = ship.hits.map((h, i) => (i === index ? true : h));
    const updated = { ...ship, hits };
    if (isShipSunk(updated)) sunk = updated;
    return updated;
  });

  const hit = ships.some((ship, i) => ship !== board.ships[i]);
  const shots = board.shots.map((rowShots, r) =>
    r === target.row
      ? rowShots.map((s, c) => (c === target.col ? (hit ? "hit" : "miss") : s))
      : rowShots,
  );

  const next: Board = { ships, shots };
  return {
    board: next,
    result: { hit, sunk, allSunk: ships.every(isShipSunk) },
  };
}
