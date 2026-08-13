export const BOARD_SIZE = 10;

export type Orientation = "horizontal" | "vertical";

export type ShipId = "carrier" | "battleship" | "cruiser" | "submarine" | "destroyer";

export interface ShipSpec {
  id: ShipId;
  name: string;
  length: number;
}

export const SHIP_SPECS: readonly ShipSpec[] = [
  { id: "carrier", name: "Carrier", length: 5 },
  { id: "battleship", name: "Battleship", length: 4 },
  { id: "cruiser", name: "Cruiser", length: 3 },
  { id: "submarine", name: "Submarine", length: 3 },
  { id: "destroyer", name: "Destroyer", length: 2 },
];

export interface Coord {
  row: number;
  col: number;
}

export interface Ship extends ShipSpec {
  cells: Coord[];
  hits: boolean[];
}

export type CellState = "empty" | "ship" | "hit" | "miss";

export interface Board {
  ships: Ship[];
  /** Cells the opponent has already fired at, indexed [row][col]. */
  shots: ("hit" | "miss" | null)[][];
}

export type Player = "human" | "computer";

export type Phase = "placement" | "playing" | "gameOver";

export interface ShotResult {
  hit: boolean;
  sunk: Ship | null;
  allSunk: boolean;
}
