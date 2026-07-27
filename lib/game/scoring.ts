import { haversineDistanceKm } from "./haversine";
import type { LatLng } from "./types";

export const MAX_SCORE = 5000;

/**
 * World-map scale constant approximating GeoGuessr's own curve: score decays
 * exponentially with distance and hits ~0 past a few thousand km.
 */
const SCALE_KM = 2000;

/** 0-5000 points based on great-circle distance between guess and target. */
export function calculateScore(distanceKm: number): number {
  if (distanceKm < 0.15) return MAX_SCORE;
  const score = MAX_SCORE * Math.exp(-distanceKm / SCALE_KM);
  return Math.max(0, Math.round(score));
}

export function scoreGuess(
  guess: LatLng,
  target: LatLng,
): { distanceKm: number; score: number } {
  const distanceKm = haversineDistanceKm(guess, target);
  return { distanceKm, score: calculateScore(distanceKm) };
}
