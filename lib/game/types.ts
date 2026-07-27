export type LatLng = {
  lat: number;
  lng: number;
};

/**
 * One panorama location in a location set.
 * panoramaUrl points at an equirectangular (360) jpg/png consumed by PanoramaViewer.
 * Free datasets can be built from Mapillary 360 image downloads or Wikimedia Commons
 * "Category:360-degree panoramas" images — see README for sourcing notes.
 */
export type GameLocation = {
  id: string;
  lat: number;
  lng: number;
  panoramaUrl: string;
  /** initial camera heading in degrees, 0 = north */
  heading?: number;
  country?: string;
  label?: string;
};

export type LocationSet = {
  id: string;
  name: string;
  locations: GameLocation[];
};

export type RoundSettings = {
  roundCount: number;
  /** seconds, null = unlimited */
  timePerRound: number | null;
  locationSetId: string;
};

export type Player = {
  id: string;
  name: string;
  color: string;
  isHost: boolean;
  totalScore: number;
};

export type PlayerGuess = {
  playerId: string;
  lat: number;
  lng: number;
  distanceKm: number;
  score: number;
  submittedAt: number;
};

export type RoundResult = {
  roundIndex: number;
  location: GameLocation;
  guesses: PlayerGuess[];
};

export type GamePhase = "lobby" | "playing" | "round-result" | "final";

export type RoomState = {
  roomId: string;
  hostId: string;
  settings: RoundSettings;
  players: Player[];
  phase: GamePhase;
  currentRoundIndex: number;
  /** The target for the round in progress. Only set while phase === "playing" | "round-result". */
  currentLocation: GameLocation | null;
  roundStartedAt: number | null;
  rounds: RoundResult[];
};

/** Events broadcast over the Supabase realtime channel `room:{roomId}` */
export type ClientAction =
  | { type: "update_settings"; settings: Partial<RoundSettings> }
  | { type: "start_game" }
  | { type: "submit_guess"; lat: number; lng: number }
  | { type: "next_round" }
  | { type: "play_again" };

export type HostBroadcast = { type: "state_sync"; state: RoomState };
