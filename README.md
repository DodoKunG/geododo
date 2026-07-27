# GeoGuessr Clone

Real-time multiplayer location-guessing game. Next.js App Router + TypeScript, Tailwind + shadcn/ui-style
components, Leaflet for maps, Photo Sphere Viewer for 360 panoramas, Supabase Realtime for multiplayer.
Deploys to Vercel with zero custom backend.

## Project structure

```
app/
  page.tsx                 Home: create room / join room by code
  room/[roomId]/page.tsx   Lobby + gameplay + round results + final leaderboard (phase-driven)
  api/score/route.ts       Optional Edge Function: server-authoritative scoring
  layout.tsx, globals.css

components/
  ui/                      button, card, input, badge (shadcn-style primitives)
  game/
    PanoramaViewer.tsx     360 panorama viewer (@photo-sphere-viewer/core)
    GuessMap.tsx            Leaflet minimap for placing a guess pin
    RoundResultMap.tsx      Leaflet map with guess -> target lines after a round
    Timer.tsx                Countdown for the current round
    PlayerList.tsx           Real-time player list / "submitted" status
    Leaderboard.tsx           Ranked final standings
    LobbySettings.tsx         Host-only round/time/location-set controls

hooks/
  useRoomChannel.ts        Host-authoritative multiplayer state machine over Supabase Realtime

lib/
  game/
    types.ts               RoomState, Player, GameLocation, ClientAction, etc.
    haversine.ts            Great-circle distance
    scoring.ts               Distance -> 0-5000 point curve
    locations.ts              Sample location set + round-picking helper
  supabase/client.ts        Browser Supabase client
  utils.ts                  cn() class helper

public/panoramas/          Drop your own equirectangular images here
```

## How multiplayer works

No Postgres tables, no custom server — this uses Supabase Realtime purely as a transport:

- Every player joins a **Presence** channel `room:{roomId}` so player-list changes propagate instantly.
- The room creator's browser tab is the **host** and holds the canonical `RoomState`. Every other client
  is a "dumb" renderer of the last state it received.
- Non-host actions (submit a guess, change a setting, start the game) are sent as `client_action`
  broadcasts; the host applies them and rebroadcasts the full `state_sync`.
- Scoring (Haversine distance -> points) runs on the host the instant a guess comes in — no extra round
  trip needed for gameplay to feel real-time.

This keeps the whole app serverless-friendly (nothing to host except static Next.js + Edge Functions), but
it has a real limitation worth knowing: **if the host's tab closes, the room state is lost** — there's no
persistence or host migration. For a production version, persist `RoomState` in Supabase Postgres (or
Vercel KV) and pick a new host on disconnect; the `useRoomChannel` hook is the one place that would change.

## Setup

```bash
npm install
cp .env.example .env.local
```

Fill in `.env.local`:

- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` — create a free project at
  [supabase.com](https://supabase.com). No tables or migrations needed — Realtime (Broadcast + Presence) is
  enabled by default on the anon key.
- `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` — only needed if you swap `GuessMap`/`PanoramaViewer` for the Google
  Maps + Street View implementation (see "Swapping to Google Maps" below).
- `NEXT_PUBLIC_MAPILLARY_ACCESS_TOKEN` — only needed by your own tooling/scripts if you fetch panorama
  imagery from Mapillary's API to build a location set.

```bash
npm run dev
```

## Building a location set

`lib/game/locations.ts` holds the location data — see the `GameLocation` type in `lib/game/types.ts`:

```ts
type GameLocation = {
  id: string;
  lat: number;
  lng: number;
  panoramaUrl: string; // equirectangular (2:1) jpg/png
  heading?: number;    // initial camera yaw in degrees
  country?: string;
  label?: string;
};
```

The shipped sample set points at `/public/panoramas/*.jpg` placeholders — add real equirectangular images
there (or point `panoramaUrl` at a CDN URL) sourced from:

- Wikimedia Commons ["Category:Equirectangular panoramas"](https://commons.wikimedia.org) (public domain /
  CC-licensed)
- Mapillary's API (`NEXT_PUBLIC_MAPILLARY_ACCESS_TOKEN`), downloaded ahead of time — Mapillary's street-level
  360 coverage is free but patchy outside major cities
- Your own 360 camera shots

Add more `LocationSet` entries to `LOCATION_SETS` in `lib/game/locations.ts` to give hosts multiple map
choices in `LobbySettings`.

## Swapping to Google Maps + Street View

The default stack (Leaflet + Photo Sphere Viewer) is free and needs no API key. If you want real Street
View coverage instead:

1. Replace `PanoramaViewer.tsx` with a Street View Panorama component from `@googlemaps/js-api-loader`,
   keyed by `lat`/`lng` instead of a static image URL.
2. Replace `GuessMap.tsx` / `RoundResultMap.tsx` with `google.maps.Map` + `Marker`/`Polyline`.
3. Drop `panoramaUrl` from `GameLocation` (Street View is looked up live by coordinates) and set
   `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`.

## Deploying to Vercel

```bash
vercel
```

Or connect the repo in the Vercel dashboard. Add the same env vars from `.env.local` under
Project Settings -> Environment Variables. Nothing else is required:

- `app/room/[roomId]/page.tsx` and friends are client components — they run in the browser and talk
  directly to Supabase, no server round trip.
- `app/api/score/route.ts` is the one server piece, and it already declares `export const runtime = "edge"`
  so it deploys as a Vercel Edge Function automatically.

## Known gaps in this starter

- No host reconnection/migration (see "How multiplayer works" above).
- No profanity filter / room-code collision retry on create.
- `public/panoramas/` ships empty — add real images before playing a full round.
