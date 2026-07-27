"use client";

import { Crown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Player, RoundResult } from "@/lib/game/types";

export function PlayerList({
  players,
  currentRound,
  showScores,
}: {
  players: Player[];
  currentRound?: RoundResult;
  showScores?: boolean;
}) {
  const sorted = showScores ? [...players].sort((a, b) => b.totalScore - a.totalScore) : players;

  return (
    <ul className="space-y-2">
      {sorted.map((p) => {
        const submitted = currentRound?.guesses.some((g) => g.playerId === p.id);
        return (
          <li key={p.id} className="flex items-center justify-between rounded-md border border-border px-3 py-2">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: p.color }} />
              <span className="text-sm font-medium">{p.name}</span>
              {p.isHost && <Crown className="h-3.5 w-3.5 text-yellow-500" />}
            </div>
            <div className="flex items-center gap-2">
              {currentRound && (
                <Badge variant={submitted ? "default" : "outline"}>{submitted ? "Ready" : "Guessing…"}</Badge>
              )}
              {showScores && <span className="text-sm font-semibold tabular-nums">{p.totalScore.toLocaleString()}</span>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
