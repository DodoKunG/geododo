"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { nanoid } from "nanoid";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { LocalPlayer } from "@/hooks/useRoomChannel";

const ROOM_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateRoomCode(): string {
  return Array.from({ length: 6 }, () => ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)]).join(
    "",
  );
}

function saveSelf(roomId: string, player: LocalPlayer) {
  sessionStorage.setItem(`geo:${roomId}`, JSON.stringify(player));
}

export default function HomePage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [mode, setMode] = useState<"create" | "join">("create");

  const createRoom = () => {
    if (!name.trim()) return;
    const roomId = generateRoomCode();
    saveSelf(roomId, { id: nanoid(8), name: name.trim(), isHost: true });
    router.push(`/room/${roomId}`);
  };

  const joinRoom = () => {
    if (!name.trim() || !joinCode.trim()) return;
    const roomId = joinCode.trim().toUpperCase();
    saveSelf(roomId, { id: nanoid(8), name: name.trim(), isHost: false });
    router.push(`/room/${roomId}`);
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-4">
      <div className="text-center">
        <h1 className="text-4xl font-extrabold tracking-tight">GeoGuessr Clone</h1>
        <p className="mt-2 text-muted-foreground">Guess the location. Race your friends. Real-time.</p>
      </div>

      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>{mode === "create" ? "Create a room" : "Join a room"}</CardTitle>
          <CardDescription>Enter your name to continue.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Input placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} maxLength={20} />

          {mode === "join" && (
            <Input
              placeholder="Room code"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              maxLength={6}
            />
          )}

          {mode === "create" ? (
            <Button className="w-full" onClick={createRoom} disabled={!name.trim()}>
              Create Room
            </Button>
          ) : (
            <Button className="w-full" onClick={joinRoom} disabled={!name.trim() || !joinCode.trim()}>
              Join Room
            </Button>
          )}

          <Button variant="ghost" className="w-full" onClick={() => setMode(mode === "create" ? "join" : "create")}>
            {mode === "create" ? "Have a room code? Join instead" : "Back to create room"}
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
