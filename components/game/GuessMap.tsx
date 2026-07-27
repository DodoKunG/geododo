"use client";

import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { LatLng } from "@/lib/game/types";

/**
 * NOTE: import this component with `next/dynamic(() => import(...), { ssr: false })`
 * — Leaflet touches `window` at module init and breaks server rendering.
 */

function pinIcon(color: string) {
  return L.divIcon({
    className: "",
    html: `<div style="width:16px;height:16px;border-radius:9999px;background:${color};border:2px solid white;box-shadow:0 0 4px rgba(0,0,0,.6)"></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

function ClickHandler({ onPick }: { onPick: (pos: LatLng) => void }) {
  useMapEvents({
    click(e) {
      onPick({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return null;
}

export function GuessMap({
  guess,
  onGuess,
  disabled,
}: {
  guess: LatLng | null;
  onGuess: (pos: LatLng) => void;
  disabled?: boolean;
}) {
  return (
    <MapContainer center={[20, 0]} zoom={2} minZoom={2} className="h-full w-full" worldCopyJump>
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      {!disabled && <ClickHandler onPick={onGuess} />}
      {guess && <Marker position={[guess.lat, guess.lng]} icon={pinIcon("#3b82f6")} />}
    </MapContainer>
  );
}
