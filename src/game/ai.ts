import { alreadyShot, key } from "./board";
import { BOARD_SIZE, Board, Coord, Ship } from "./types";

export interface AiState {
  /** Cells worth trying next because they neighbour an unresolved hit. */
  targetQueue: Coord[];
  /** Hits belonging to the ship the AI is currently chasing. */
  currentHits: Coord[];
}

export function createAiState(): AiState {
  return { targetQueue: [], currentHits: [] };
}

function neighbours({ row, col }: Coord): Coord[] {
  return [
    { row: row - 1, col },
    { row: row + 1, col },
    { row, col: col - 1 },
    { row, col: col + 1 },
  ];
}

function isValidTarget(board: Board, cell: Coord): boolean {
  return (
    cell.row >= 0 &&
    cell.row < BOARD_SIZE &&
    cell.col >= 0 &&
    cell.col < BOARD_SIZE &&
    !alreadyShot(board, cell)
  );
}

/**
 * Once two hits line up, the ship must run along that line, so only the two
 * cells extending the line are worth trying.
 */
function lineTargets(board: Board, hits: Coord[]): Coord[] {
  if (hits.length < 2) return [];
  const sameRow = hits.every((h) => h.row === hits[0].row);
  const sameCol = hits.every((h) => h.col === hits[0].col);
  if (sameRow) {
    const cols = hits.map((h) => h.col);
    return [
      { row: hits[0].row, col: Math.min(...cols) - 1 },
      { row: hits[0].row, col: Math.max(...cols) + 1 },
    ].filter((c) => isValidTarget(board, c));
  }
  if (sameCol) {
    const rows = hits.map((h) => h.row);
    return [
      { row: Math.min(...rows) - 1, col: hits[0].col },
      { row: Math.max(...rows) + 1, col: hits[0].col },
    ].filter((c) => isValidTarget(board, c));
  }
  return [];
}

function huntCandidates(board: Board): Coord[] {
  const all: Coord[] = [];
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (!alreadyShot(board, { row, col })) all.push({ row, col });
    }
  }
  // The smallest ship is 2 long, so it must cover a cell on the checkerboard
  // pattern; searching only those halves the shots needed to find it.
  const parity = all.filter((c) => (c.row + c.col) % 2 === 0);
  return parity.length > 0 ? parity : all;
}

/** Picks the AI's next shot against `board` (the board being fired upon). */
export function chooseAiMove(
  board: Board,
  state: AiState,
  random: () => number = Math.random,
): Coord {
  const line = lineTargets(board, state.currentHits);
  const queue = (line.length > 0 ? line : state.targetQueue).filter((c) =>
    isValidTarget(board, c),
  );
  if (queue.length > 0) return queue[0];

  const candidates = huntCandidates(board);
  return candidates[Math.floor(random() * candidates.length)];
}

/** Updates AI memory after its shot at `target` resolved. */
export function updateAiState(
  state: AiState,
  target: Coord,
  hit: boolean,
  sunk: Ship | null,
): AiState {
  if (sunk) {
    const sunkCells = new Set(sunk.cells.map(key));
    const remainingHits = [...state.currentHits, target].filter(
      (c) => !sunkCells.has(key(c)),
    );
    // Any hits not belonging to the sunk ship keep an adjacent search alive.
    return {
      currentHits: remainingHits,
      targetQueue: remainingHits.flatMap(neighbours),
    };
  }

  if (!hit) {
    return {
      ...state,
      targetQueue: state.targetQueue.filter((c) => key(c) !== key(target)),
    };
  }

  const currentHits = [...state.currentHits, target];
  const queue = [
    ...state.targetQueue.filter((c) => key(c) !== key(target)),
    ...neighbours(target),
  ];
  const seen = new Set<string>();
  return {
    currentHits,
    targetQueue: queue.filter((c) => {
      const k = key(c);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    }),
  };
}
