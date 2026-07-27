"use client";

import { Trophy } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Player } from "@/lib/game/types";

const MEDAL_COLORS = ["text-yellow-500", "text-gray-400", "text-amber-700"];

export function Leaderboard({ players }: { players: Player[] }) {
  const ranked = [...players].sort((a, b) => b.totalScore - a.totalScore);

  return (
    <ol className="space-y-2">
      {ranked.map((p, i) => (
        <li
          key={p.id}
          className={cn(
            "flex items-center justify-between rounded-lg border border-border px-4 py-3",
            i === 0 && "border-yellow-500/50 bg-yellow-500/5",
          )}
        >
          <div className="flex items-center gap-3">
            <span className="flex w-6 justify-center font-bold tabular-nums">
              {i < 3 ? <Trophy className={cn("h-5 w-5", MEDAL_COLORS[i])} /> : i + 1}
            </span>
            <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: p.color }} />
            <span className="font-medium">{p.name}</span>
          </div>
          <span className="font-bold tabular-nums">{p.totalScore.toLocaleString()} pts</span>
        </li>
      ))}
    </ol>
  );
}
