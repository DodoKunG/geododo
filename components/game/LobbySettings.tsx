"use client";

import { Button } from "@/components/ui/button";
import { LOCATION_SETS } from "@/lib/game/locations";
import type { RoundSettings } from "@/lib/game/types";

const ROUND_OPTIONS = [3, 5, 8];
const TIME_OPTIONS: (number | null)[] = [30, 60, 120, null];

export function LobbySettings({
  settings,
  isHost,
  playerCount,
  onChange,
  onStart,
}: {
  settings: RoundSettings;
  isHost: boolean;
  playerCount: number;
  onChange: (settings: Partial<RoundSettings>) => void;
  onStart: () => void;
}) {
  return (
    <div className="space-y-5">
      <div>
        <p className="mb-1.5 text-sm font-medium">Rounds</p>
        <div className="flex gap-2">
          {ROUND_OPTIONS.map((n) => (
            <Button
              key={n}
              type="button"
              size="sm"
              variant={settings.roundCount === n ? "default" : "outline"}
              disabled={!isHost}
              onClick={() => onChange({ roundCount: n })}
            >
              {n}
            </Button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-sm font-medium">Time per round</p>
        <div className="flex gap-2">
          {TIME_OPTIONS.map((t) => (
            <Button
              key={t ?? "unlimited"}
              type="button"
              size="sm"
              variant={settings.timePerRound === t ? "default" : "outline"}
              disabled={!isHost}
              onClick={() => onChange({ timePerRound: t })}
            >
              {t ? `${t}s` : "Unlimited"}
            </Button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-sm font-medium">Location set</p>
        <div className="flex flex-wrap gap-2">
          {LOCATION_SETS.map((s) => (
            <Button
              key={s.id}
              type="button"
              size="sm"
              variant={settings.locationSetId === s.id ? "default" : "outline"}
              disabled={!isHost}
              onClick={() => onChange({ locationSetId: s.id })}
            >
              {s.name}
            </Button>
          ))}
        </div>
      </div>

      {isHost ? (
        <Button className="w-full" size="lg" onClick={onStart} disabled={playerCount < 1}>
          Start Game
        </Button>
      ) : (
        <p className="text-center text-sm text-muted-foreground">Waiting for the host to start…</p>
      )}
    </div>
  );
}
