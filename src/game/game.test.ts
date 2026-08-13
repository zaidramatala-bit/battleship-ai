import { describe, expect, it } from "vitest";
import {
  canPlaceShip,
  createEmptyBoard,
  placeShip,
  randomBoard,
  receiveAttack,
} from "./board";
import { chooseAiMove, createAiState, updateAiState } from "./ai";
import { BOARD_SIZE, Coord, SHIP_SPECS } from "./types";

const carrier = SHIP_SPECS[0];
const destroyer = SHIP_SPECS[4];

describe("placement", () => {
  it("rejects ships that run off the board", () => {
    const board = createEmptyBoard();
    expect(canPlaceShip(board, { row: 0, col: 6 }, 5, "horizontal")).toBe(false);
    expect(canPlaceShip(board, { row: 6, col: 0 }, 5, "vertical")).toBe(false);
    expect(canPlaceShip(board, { row: 0, col: 5 }, 5, "horizontal")).toBe(true);
  });

  it("rejects overlapping ships", () => {
    const board = placeShip(createEmptyBoard(), carrier, { row: 2, col: 2 }, "horizontal");
    expect(canPlaceShip(board, { row: 0, col: 4 }, 4, "vertical")).toBe(false);
    expect(canPlaceShip(board, { row: 3, col: 2 }, 4, "horizontal")).toBe(true);
  });

  it("places all five ships without overlap", () => {
    const board = randomBoard();
    const cells = board.ships.flatMap((s) => s.cells.map((c) => `${c.row},${c.col}`));
    expect(board.ships).toHaveLength(5);
    expect(new Set(cells).size).toBe(cells.length);
    expect(cells).toHaveLength(5 + 4 + 3 + 3 + 2);
  });
});

describe("attacks", () => {
  it("records hits, misses, sinking and victory", () => {
    let board = placeShip(createEmptyBoard(), destroyer, { row: 0, col: 0 }, "horizontal");

    const miss = receiveAttack(board, { row: 5, col: 5 });
    expect(miss.result.hit).toBe(false);
    board = miss.board;

    const hit = receiveAttack(board, { row: 0, col: 0 });
    expect(hit.result.hit).toBe(true);
    expect(hit.result.sunk).toBeNull();
    board = hit.board;

    const sink = receiveAttack(board, { row: 0, col: 1 });
    expect(sink.result.sunk?.name).toBe("Destroyer");
    expect(sink.result.allSunk).toBe(true);
  });

  it("refuses to attack the same cell twice", () => {
    const { board } = receiveAttack(randomBoard(), { row: 4, col: 4 });
    expect(() => receiveAttack(board, { row: 4, col: 4 })).toThrow();
  });
});

describe("ai", () => {
  it("never repeats a shot and eventually sinks everything", () => {
    let board = randomBoard();
    let ai = createAiState();
    const seen = new Set<string>();
    let shots = 0;

    while (!board.ships.every((s) => s.hits.every(Boolean))) {
      const target = chooseAiMove(board, ai);
      const k = `${target.row},${target.col}`;
      expect(seen.has(k)).toBe(false);
      seen.add(k);
      const { board: next, result } = receiveAttack(board, target);
      board = next;
      ai = updateAiState(ai, target, result.hit, result.sunk);
      shots++;
      expect(shots).toBeLessThanOrEqual(BOARD_SIZE * BOARD_SIZE);
    }
  });

  it("targets cells adjacent to a hit", () => {
    const board = placeShip(createEmptyBoard(), carrier, { row: 4, col: 3 }, "horizontal");
    const first: Coord = { row: 4, col: 3 };
    const { board: next, result } = receiveAttack(board, first);
    const ai = updateAiState(createAiState(), first, result.hit, result.sunk);

    const move = chooseAiMove(next, ai);
    const adjacent =
      Math.abs(move.row - first.row) + Math.abs(move.col - first.col) === 1;
    expect(adjacent).toBe(true);
  });

  it("hunts on average faster than firing at random", () => {
    const totals = { ai: 0, random: 0 };
    for (let game = 0; game < 25; game++) {
      totals.ai += playGame(true);
      totals.random += playGame(false);
    }
    expect(totals.ai).toBeLessThan(totals.random);
  });
});

function playGame(useTargeting: boolean): number {
  let board = randomBoard();
  let ai = createAiState();
  let shots = 0;
  while (!board.ships.every((s) => s.hits.every(Boolean))) {
    const target = useTargeting
      ? chooseAiMove(board, ai)
      : randomUnshot(board);
    const { board: next, result } = receiveAttack(board, target);
    board = next;
    if (useTargeting) ai = updateAiState(ai, target, result.hit, result.sunk);
    shots++;
  }
  return shots;
}

function randomUnshot(board: ReturnType<typeof randomBoard>): Coord {
  const open: Coord[] = [];
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (board.shots[row][col] === null) open.push({ row, col });
    }
  }
  return open[Math.floor(Math.random() * open.length)];
}
