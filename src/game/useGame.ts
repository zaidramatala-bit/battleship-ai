"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  alreadyShot,
  canPlaceShip,
  createEmptyBoard,
  placeShip,
  randomBoard,
  receiveAttack,
} from "./board";
import { AiState, chooseAiMove, createAiState, updateAiState } from "./ai";
import {
  Board,
  Coord,
  Orientation,
  Phase,
  Player,
  SHIP_SPECS,
  ShipSpec,
} from "./types";

const AI_DELAY_MS = 700;

export interface GameState {
  phase: Phase;
  playerBoard: Board;
  computerBoard: Board;
  turn: Player;
  winner: Player | null;
  log: string[];
}

function initialState(): GameState {
  return {
    phase: "placement",
    playerBoard: createEmptyBoard(),
    computerBoard: randomBoard(),
    turn: "human",
    winner: null,
    log: [],
  };
}

function describe({ row, col }: Coord): string {
  return `${String.fromCharCode(65 + col)}${row + 1}`;
}

export function useGame() {
  // Boards are randomised, so they are created after mount to keep the
  // server-rendered markup and the first client render identical.
  const [state, setState] = useState<GameState | null>(null);
  const [orientation, setOrientation] = useState<Orientation>("horizontal");
  const aiState = useRef<AiState>(createAiState());
  const busy = useRef(false);

  const newGame = useCallback(() => {
    aiState.current = createAiState();
    busy.current = false;
    setState(initialState());
    setOrientation("horizontal");
  }, []);

  useEffect(() => {
    newGame();
  }, [newGame]);

  const placedCount = state?.playerBoard.ships.length ?? 0;
  const nextShip: ShipSpec | null = SHIP_SPECS[placedCount] ?? null;

  const placePlayerShip = useCallback(
    (start: Coord) => {
      setState((prev) => {
        if (!prev || prev.phase !== "placement") return prev;
        const spec = SHIP_SPECS[prev.playerBoard.ships.length];
        if (!spec) return prev;
        if (!canPlaceShip(prev.playerBoard, start, spec.length, orientation)) {
          return prev;
        }
        const playerBoard = placeShip(prev.playerBoard, spec, start, orientation);
        const done = playerBoard.ships.length === SHIP_SPECS.length;
        return {
          ...prev,
          playerBoard,
          phase: done ? "playing" : "placement",
          log: done ? ["Fleet deployed. Your move."] : prev.log,
        };
      });
    },
    [orientation],
  );

  const randomisePlayerShips = useCallback(() => {
    setState((prev) =>
      prev && prev.phase === "placement"
        ? {
            ...prev,
            playerBoard: randomBoard(),
            phase: "playing",
            log: ["Fleet deployed. Your move."],
          }
        : prev,
    );
  }, []);

  const resetPlacement = useCallback(() => {
    setState((prev) =>
      prev && prev.phase === "placement"
        ? { ...prev, playerBoard: createEmptyBoard() }
        : prev,
    );
  }, []);

  // Firing mutates AI memory, so the move is computed outside the state
  // updater (React may call updaters more than once per render).
  const computerTurn = useCallback((board: Board) => {
    const target = chooseAiMove(board, aiState.current);
    const { board: nextBoard, result } = receiveAttack(board, target);
    aiState.current = updateAiState(
      aiState.current,
      target,
      result.hit,
      result.sunk,
    );
    const messages = [
      `Computer fired at ${describe(target)} — ${result.hit ? "hit" : "miss"}.`,
    ];
    if (result.sunk) messages.push(`Your ${result.sunk.name} was sunk!`);
    if (result.allSunk) messages.push("The computer wins.");
    busy.current = false;
    setState((prev) =>
      prev
        ? {
            ...prev,
            playerBoard: nextBoard,
            turn: "human",
            phase: result.allSunk ? "gameOver" : "playing",
            winner: result.allSunk ? "computer" : null,
            log: [...messages, ...prev.log],
          }
        : prev,
    );
  }, []);

  const fireAtComputer = useCallback(
    (target: Coord) => {
      if (busy.current || !state) return;
      if (state.phase !== "playing" || state.turn !== "human") return;
      if (alreadyShot(state.computerBoard, target)) return;

      const { board, result } = receiveAttack(state.computerBoard, target);
      const messages = [
        `You fired at ${describe(target)} — ${result.hit ? "hit" : "miss"}.`,
      ];
      if (result.sunk) messages.push(`You sank the computer's ${result.sunk.name}!`);
      if (result.allSunk) messages.push("You win!");

      busy.current = true;
      setState((prev) =>
        prev
          ? {
              ...prev,
              computerBoard: board,
              turn: result.allSunk ? "human" : "computer",
              phase: result.allSunk ? "gameOver" : "playing",
              winner: result.allSunk ? "human" : null,
              log: [...messages, ...prev.log],
            }
          : prev,
      );

      if (result.allSunk) busy.current = false;
      else window.setTimeout(() => computerTurn(state.playerBoard), AI_DELAY_MS);
    },
    [computerTurn, state],
  );

  return {
    state,
    orientation,
    setOrientation,
    nextShip,
    placePlayerShip,
    randomisePlayerShips,
    resetPlacement,
    fireAtComputer,
    newGame,
  };
}
