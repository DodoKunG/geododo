"use client";

import { Fragment } from "react";
import { MapContainer, TileLayer, Marker, Polyline, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { GameLocation, Player, PlayerGuess } from "@/lib/game/types";

/** Same SSR caveat as GuessMap — import via next/dynamic with ssr: false. */

function dotIcon(color: string, size = 16) {
  return L.divIcon({
    className: "",
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${color};border:2px solid white;box-shadow:0 0 4px rgba(0,0,0,.6)"></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

export function RoundResultMap({
  location,
  guesses,
  players,
}: {
  location: GameLocation;
  guesses: PlayerGuess[];
  players: Player[];
}) {
  return (
    <MapContainer center={[location.lat, location.lng]} zoom={2} minZoom={2} className="h-full w-full" worldCopyJump>
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      <Marker position={[location.lat, location.lng]} icon={dotIcon("#111827", 20)}>
        <Popup>Actual location{location.label ? ` — ${location.label}` : ""}</Popup>
      </Marker>
      {guesses.map((g) => {
        const player = players.find((p) => p.id === g.playerId);
        const color = player?.color ?? "#9ca3af";
        return (
          <Fragment key={g.playerId}>
            <Marker position={[g.lat, g.lng]} icon={dotIcon(color)}>
              <Popup>
                {player?.name ?? "Player"} — {g.distanceKm.toFixed(1)} km — {g.score.toLocaleString()} pts
              </Popup>
            </Marker>
            <Polyline
              positions={[
                [g.lat, g.lng],
                [location.lat, location.lng],
              ]}
              pathOptions={{ color, dashArray: "4 6", weight: 2 }}
            />
          </Fragment>
        );
      })}
    </MapContainer>
  );
}
