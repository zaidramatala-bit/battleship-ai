import { isShipSunk } from "@/game/board";
import { Board, SHIP_SPECS } from "@/game/types";

export function FleetStatus({ board, title }: { board: Board; title: string }) {
  return (
    <div className="rounded-lg bg-slate-900/60 p-3 ring-1 ring-slate-700">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
        {title}
      </h3>
      <ul className="space-y-1 text-sm">
        {SHIP_SPECS.map((spec) => {
          const ship = board.ships.find((s) => s.id === spec.id);
          const sunk = ship ? isShipSunk(ship) : false;
          return (
            <li
              key={spec.id}
              className={`flex items-center justify-between gap-4 ${
                sunk ? "text-rose-400 line-through" : "text-slate-200"
              }`}
            >
              <span>{spec.name}</span>
              <span className="text-slate-500">{spec.length}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
