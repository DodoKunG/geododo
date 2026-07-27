"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase/client";
import { pickRoundLocations } from "@/lib/game/locations";
import { scoreGuess } from "@/lib/game/scoring";
import type {
  ClientAction,
  HostBroadcast,
  Player,
  RoomState,
  RoundResult,
  RoundSettings,
} from "@/lib/game/types";

export const DEFAULT_SETTINGS: RoundSettings = {
  roundCount: 5,
  timePerRound: 60,
  locationSetId: "world-landmarks",
};

const PLAYER_COLORS = [
  "#ef4444",
  "#3b82f6",
  "#22c55e",
  "#eab308",
  "#a855f7",
  "#ec4899",
  "#06b6d4",
  "#f97316",
];

export type LocalPlayer = { id: string; name: string; isHost: boolean };

function recomputeTotals(players: Player[], rounds: RoundResult[]): Player[] {
  return players.map((p) => ({
    ...p,
    totalScore: rounds
      .flatMap((r) => r.guesses)
      .filter((g) => g.playerId === p.id)
      .reduce((sum, g) => sum + g.score, 0),
  }));
}

function initialState(roomId: string, host: LocalPlayer): RoomState {
  return {
    roomId,
    hostId: host.id,
    settings: DEFAULT_SETTINGS,
    players: [
      { id: host.id, name: host.name, color: PLAYER_COLORS[0], isHost: true, totalScore: 0 },
    ],
    phase: "lobby",
    currentRoundIndex: -1,
    currentLocation: null,
    roundStartedAt: null,
    rounds: [],
  };
}

/**
 * Host-authoritative multiplayer room over Supabase Realtime.
 * The host keeps the canonical RoomState in memory and rebroadcasts it on every
 * change; every other client is a dumb renderer of the last `state_sync` it saw
 * and sends `client_action` events for the host to apply. No Postgres tables,
 * no server process — works entirely on Vercel's serverless/edge model.
 */
export function useRoomChannel(roomId: string, self: LocalPlayer) {
  const [state, setState] = useState<RoomState | null>(
    self.isHost ? initialState(roomId, self) : null,
  );
  const [connected, setConnected] = useState(false);

  const channelRef = useRef<RealtimeChannel | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const roundLocationsRef = useRef(
    pickRoundLocations(DEFAULT_SETTINGS.locationSetId, DEFAULT_SETTINGS.roundCount),
  );
  const roundTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const broadcastState = useCallback((next: RoomState) => {
    setState(next);
    channelRef.current?.send({
      type: "broadcast",
      event: "state_sync",
      payload: { type: "state_sync", state: next } satisfies HostBroadcast,
    });
  }, []);

  const applyAction = useCallback(
    (action: ClientAction, fromPlayerId: string) => {
      const current = stateRef.current;
      if (!current) return;
      let next: RoomState = current;

      switch (action.type) {
        case "update_settings": {
          next = { ...current, settings: { ...current.settings, ...action.settings } };
          roundLocationsRef.current = pickRoundLocations(
            next.settings.locationSetId,
            next.settings.roundCount,
          );
          break;
        }

        case "start_game": {
          roundLocationsRef.current = pickRoundLocations(
            current.settings.locationSetId,
            current.settings.roundCount,
          );
          next = {
            ...current,
            phase: "playing",
            currentRoundIndex: 0,
            currentLocation: roundLocationsRef.current[0],
            roundStartedAt: Date.now(),
            rounds: [],
          };
          break;
        }

        case "submit_guess": {
          if (current.phase !== "playing" || !current.currentLocation) break;
          const location = current.currentLocation;
          const { distanceKm, score } = scoreGuess(
            { lat: action.lat, lng: action.lng },
            { lat: location.lat, lng: location.lng },
          );
          const guess = {
            playerId: fromPlayerId,
            lat: action.lat,
            lng: action.lng,
            distanceKm,
            score,
            submittedAt: Date.now(),
          };

          const rounds = [...current.rounds];
          let round = rounds[current.currentRoundIndex];
          if (!round) {
            round = { roundIndex: current.currentRoundIndex, location, guesses: [] };
          }
          const others = round.guesses.filter((g) => g.playerId !== fromPlayerId);
          round = { ...round, guesses: [...others, guess] };
          rounds[current.currentRoundIndex] = round;

          const allSubmitted = current.players.every((p) =>
            round.guesses.some((g) => g.playerId === p.id),
          );

          next = {
            ...current,
            rounds,
            phase: allSubmitted ? "round-result" : current.phase,
          };
          break;
        }

        case "next_round": {
          const nextIndex = current.currentRoundIndex + 1;
          next =
            nextIndex >= current.settings.roundCount
              ? { ...current, phase: "final", currentLocation: null }
              : {
                  ...current,
                  phase: "playing",
                  currentRoundIndex: nextIndex,
                  currentLocation: roundLocationsRef.current[nextIndex],
                  roundStartedAt: Date.now(),
                };
          break;
        }

        case "play_again": {
          roundLocationsRef.current = pickRoundLocations(
            current.settings.locationSetId,
            current.settings.roundCount,
          );
          next = {
            ...current,
            phase: "lobby",
            currentRoundIndex: -1,
            currentLocation: null,
            roundStartedAt: null,
            rounds: [],
            players: current.players.map((p) => ({ ...p, totalScore: 0 })),
          };
          break;
        }
      }

      if (next !== current) {
        next = { ...next, players: recomputeTotals(next.players, next.rounds) };
        broadcastState(next);
      }
    },
    [broadcastState],
  );

  // Host: force the round to close if the timer runs out before everyone submits.
  useEffect(() => {
    if (!self.isHost) return;
    if (roundTimeoutRef.current) clearTimeout(roundTimeoutRef.current);
    if (!state || state.phase !== "playing" || !state.settings.timePerRound || !state.roundStartedAt) {
      return;
    }
    const elapsed = Date.now() - state.roundStartedAt;
    const remaining = state.settings.timePerRound * 1000 - elapsed;
    if (remaining <= 0) return;

    roundTimeoutRef.current = setTimeout(() => {
      const current = stateRef.current;
      if (!current || current.phase !== "playing" || !current.currentLocation) return;
      const rounds = [...current.rounds];
      const round =
        rounds[current.currentRoundIndex] ??
        ({
          roundIndex: current.currentRoundIndex,
          location: current.currentLocation,
          guesses: [],
        } as RoundResult);
      rounds[current.currentRoundIndex] = round;
      const next = {
        ...current,
        rounds,
        phase: "round-result" as const,
        players: recomputeTotals(current.players, rounds),
      };
      broadcastState(next);
    }, remaining);

    return () => {
      if (roundTimeoutRef.current) clearTimeout(roundTimeoutRef.current);
    };
  }, [self.isHost, state, broadcastState]);

  // Channel lifecycle: presence (player list) + broadcast (state sync / actions).
  useEffect(() => {
    const channel = supabase.channel(`room:${roomId}`, {
      config: { presence: { key: self.id } },
    });
    channelRef.current = channel;

    channel.on("broadcast", { event: "state_sync" }, ({ payload }) => {
      if (!self.isHost) {
        setState((payload as HostBroadcast).state);
      }
    });

    channel.on("broadcast", { event: "client_action" }, ({ payload }) => {
      if (!self.isHost) return;
      const { action, playerId } = payload as { action: ClientAction; playerId: string };
      applyAction(action, playerId);
    });

    if (self.isHost) {
      channel.on("presence", { event: "sync" }, () => {
        const presenceState = channel.presenceState<{ name: string }>();
        const current = stateRef.current;
        if (!current) return;

        const presentIds = Object.keys(presenceState);
        const knownIds = new Set(current.players.map((p) => p.id));
        const newPlayers: Player[] = [...current.players];

        for (const id of presentIds) {
          if (knownIds.has(id)) continue;
          const meta = presenceState[id]?.[0];
          newPlayers.push({
            id,
            name: meta?.name ?? "Player",
            color: PLAYER_COLORS[newPlayers.length % PLAYER_COLORS.length],
            isHost: id === current.hostId,
            totalScore: 0,
          });
        }

        // Drop players who disconnected during the lobby (keep them once a game is live).
        const stillPresent =
          current.phase === "lobby"
            ? newPlayers.filter((p) => p.id === current.hostId || presentIds.includes(p.id))
            : newPlayers;

        if (
          stillPresent.length !== current.players.length ||
          stillPresent.some((p, i) => p.id !== current.players[i]?.id)
        ) {
          broadcastState({ ...current, players: stillPresent });
        }
      });
    }

    channel.subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        setConnected(true);
        await channel.track({ name: self.name });
        if (self.isHost && stateRef.current) {
          broadcastState(stateRef.current);
        }
      }
    });

    return () => {
      channel.unsubscribe();
      channelRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, self.id]);

  const dispatch = useCallback(
    (action: ClientAction) => {
      if (self.isHost) {
        applyAction(action, self.id);
      } else {
        channelRef.current?.send({
          type: "broadcast",
          event: "client_action",
          payload: { action, playerId: self.id },
        });
      }
    },
    [self.id, self.isHost, applyAction],
  );

  return { state, connected, dispatch };
}
