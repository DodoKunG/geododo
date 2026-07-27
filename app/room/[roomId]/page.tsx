"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { nanoid } from "nanoid";
import { useRoomChannel, type LocalPlayer } from "@/hooks/useRoomChannel";
import { PanoramaViewer } from "@/components/game/PanoramaViewer";
import { Timer } from "@/components/game/Timer";
import { PlayerList } from "@/components/game/PlayerList";
import { Leaderboard } from "@/components/game/Leaderboard";
import { LobbySettings } from "@/components/game/LobbySettings";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { LatLng } from "@/lib/game/types";

// Leaflet touches `window` at import time, so these must never render on the server.
const GuessMap = dynamic(() => import("@/components/game/GuessMap").then((m) => m.GuessMap), { ssr: false });
const RoundResultMap = dynamic(() => import("@/components/game/RoundResultMap").then((m) => m.RoundResultMap), {
  ssr: false,
});

const STORAGE_PREFIX = "geo:";

export default function RoomPage() {
  const params = useParams<{ roomId: string }>();
  const roomId = params.roomId.toUpperCase();

  const [self, setSelf] = useState<LocalPlayer | null | undefined>(undefined);
  const [nameInput, setNameInput] = useState("");

  useEffect(() => {
    const raw = sessionStorage.getItem(STORAGE_PREFIX + roomId);
    setSelf(raw ? (JSON.parse(raw) as LocalPlayer) : null);
  }, [roomId]);

  const joinAsGuest = () => {
    if (!nameInput.trim()) return;
    const player: LocalPlayer = { id: nanoid(8), name: nameInput.trim(), isHost: false };
    sessionStorage.setItem(STORAGE_PREFIX + roomId, JSON.stringify(player));
    setSelf(player);
  };

  if (self === undefined) return null;

  if (self === null) {
    return (
      <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4">
        <Card>
          <CardHeader>
            <CardTitle>Join room {roomId}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input
              placeholder="Your name"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && joinAsGuest()}
              maxLength={20}
            />
            <Button className="w-full" onClick={joinAsGuest} disabled={!nameInput.trim()}>
              Join
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  return <RoomGame roomId={roomId} self={self} />;
}

function RoomGame({ roomId, self }: { roomId: string; self: LocalPlayer }) {
  const { state, connected, dispatch } = useRoomChannel(roomId, self);
  const [guess, setGuess] = useState<LatLng | null>(null);

  useEffect(() => {
    setGuess(null);
  }, [state?.currentRoundIndex, state?.phase]);

  if (!state || !connected) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground">Connecting…</p>
      </main>
    );
  }

  const currentRound = state.currentRoundIndex >= 0 ? state.rounds[state.currentRoundIndex] : undefined;
  const hasSubmitted = !!currentRound?.guesses.some((g) => g.playerId === self.id);

  const copyInviteLink = () => {
    navigator.clipboard?.writeText(`${window.location.origin}/room/${roomId}`);
  };

  if (state.phase === "lobby") {
    return (
      <main className="mx-auto min-h-screen max-w-2xl px-4 py-10">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Room {roomId}</h1>
            <p className="text-sm text-muted-foreground">Share this code or the link with friends.</p>
          </div>
          <Button variant="outline" onClick={copyInviteLink}>
            Copy invite link
          </Button>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Players ({state.players.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <PlayerList players={state.players} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Settings</CardTitle>
            </CardHeader>
            <CardContent>
              <LobbySettings
                settings={state.settings}
                isHost={self.isHost}
                playerCount={state.players.length}
                onChange={(settings) => dispatch({ type: "update_settings", settings })}
                onStart={() => dispatch({ type: "start_game" })}
              />
            </CardContent>
          </Card>
        </div>
      </main>
    );
  }

  if (state.phase === "playing" && state.currentLocation) {
    return (
      <main className="relative h-screen w-screen overflow-hidden">
        <PanoramaViewer panoramaUrl={state.currentLocation.panoramaUrl} heading={state.currentLocation.heading} />

        <div className="absolute left-4 top-4 flex items-center gap-3 rounded-lg bg-background/90 px-4 py-2 shadow">
          <span className="text-sm font-semibold">
            Round {state.currentRoundIndex + 1} / {state.settings.roundCount}
          </span>
          <Timer startedAt={state.roundStartedAt} durationSeconds={state.settings.timePerRound} />
        </div>

        <div className="absolute right-4 top-4 w-56 rounded-lg bg-background/90 p-3 shadow">
          <PlayerList players={state.players} currentRound={currentRound} />
        </div>

        <div className="absolute bottom-4 right-4 h-64 w-80 overflow-hidden rounded-lg border border-border shadow-lg">
          <GuessMap guess={guess} onGuess={setGuess} disabled={hasSubmitted} />
          <Button
            className="absolute bottom-2 left-1/2 -translate-x-1/2"
            size="sm"
            disabled={!guess || hasSubmitted}
            onClick={() => guess && dispatch({ type: "submit_guess", lat: guess.lat, lng: guess.lng })}
          >
            {hasSubmitted ? "Submitted" : "Submit Guess"}
          </Button>
        </div>
      </main>
    );
  }

  if (state.phase === "round-result" && currentRound) {
    const isLastRound = state.currentRoundIndex + 1 >= state.settings.roundCount;
    return (
      <main className="mx-auto min-h-screen max-w-4xl px-4 py-8">
        <h1 className="mb-4 text-xl font-bold">Round {state.currentRoundIndex + 1} results</h1>
        <div className="grid gap-6 md:grid-cols-[2fr_1fr]">
          <div className="h-96 overflow-hidden rounded-lg border border-border">
            <RoundResultMap location={currentRound.location} guesses={currentRound.guesses} players={state.players} />
          </div>
          <Card>
            <CardHeader>
              <CardTitle>Standings</CardTitle>
            </CardHeader>
            <CardContent>
              <PlayerList players={state.players} showScores />
            </CardContent>
          </Card>
        </div>

        {self.isHost && (
          <Button className="mt-6" size="lg" onClick={() => dispatch({ type: "next_round" })}>
            {isLastRound ? "See final results" : "Next Round"}
          </Button>
        )}
      </main>
    );
  }

  if (state.phase === "final") {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-4 py-10">
        <h1 className="mb-6 text-center text-3xl font-bold">Final Results</h1>
        <Leaderboard players={state.players} />
        {self.isHost && (
          <Button className="mt-6" size="lg" onClick={() => dispatch({ type: "play_again" })}>
            Play Again
          </Button>
        )}
      </main>
    );
  }

  return null;
}
