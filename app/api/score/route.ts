import { NextRequest, NextResponse } from "next/server";
import { scoreGuess } from "@/lib/game/scoring";
import type { LatLng } from "@/lib/game/types";

// Runs on Vercel's Edge Runtime — near-zero cold start, no Node APIs.
export const runtime = "edge";

/**
 * Reference implementation of server-side scoring on Vercel Edge Functions.
 * The default game loop scores guesses on the host's client (via useRoomChannel)
 * to avoid a round trip per guess. Route to this instead if you need a
 * server-authoritative score (e.g. to stop a modified client from lying about
 * its distance) — call it from the host right before broadcasting state_sync.
 */
export async function POST(req: NextRequest) {
  const body = (await req.json()) as { guess?: LatLng; target?: LatLng };

  if (!body.guess || !body.target) {
    return NextResponse.json({ error: "guess and target are required" }, { status: 400 });
  }

  const result = scoreGuess(body.guess, body.target);
  return NextResponse.json(result);
}
