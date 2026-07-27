import type { LocationSet } from "./types";

/**
 * Sample location set. panoramaUrl paths point at /public/panoramas — drop in your
 * own equirectangular (2:1) jpg/png files there, sourced e.g. from:
 *  - Wikimedia Commons "Category:Equirectangular panoramas"
 *  - Mapillary 360 images (via their API, downloaded ahead of time)
 *  - Your own 360 camera shots
 * See README.md "Building a location set" for details.
 */
export const DEFAULT_LOCATION_SET: LocationSet = {
  id: "world-landmarks",
  name: "World Landmarks",
  locations: [
    {
      id: "loc-1",
      lat: 48.8584,
      lng: 2.2945,
      panoramaUrl: "/panoramas/paris-eiffel-tower.jpg",
      heading: 0,
      country: "France",
      label: "Paris",
    },
    {
      id: "loc-2",
      lat: 40.6892,
      lng: -74.0445,
      panoramaUrl: "/panoramas/new-york-liberty.jpg",
      heading: 0,
      country: "United States",
      label: "New York",
    },
    {
      id: "loc-3",
      lat: 35.6586,
      lng: 139.7454,
      panoramaUrl: "/panoramas/tokyo-tower.jpg",
      heading: 0,
      country: "Japan",
      label: "Tokyo",
    },
    {
      id: "loc-4",
      lat: -33.8568,
      lng: 151.2153,
      panoramaUrl: "/panoramas/sydney-opera-house.jpg",
      heading: 0,
      country: "Australia",
      label: "Sydney",
    },
    {
      id: "loc-5",
      lat: 13.4125,
      lng: 103.8667,
      panoramaUrl: "/panoramas/angkor-wat.jpg",
      heading: 0,
      country: "Cambodia",
      label: "Angkor Wat",
    },
    {
      id: "loc-6",
      lat: 41.8902,
      lng: 12.4922,
      panoramaUrl: "/panoramas/rome-colosseum.jpg",
      heading: 0,
      country: "Italy",
      label: "Rome",
    },
  ],
};

export const LOCATION_SETS: LocationSet[] = [DEFAULT_LOCATION_SET];

export function getLocationSet(id: string): LocationSet {
  return LOCATION_SETS.find((s) => s.id === id) ?? DEFAULT_LOCATION_SET;
}

/** Picks `count` locations without repeats (wraps/reshuffles if the set is smaller). */
export function pickRoundLocations(locationSetId: string, count: number) {
  const set = getLocationSet(locationSetId);
  const pool = [...set.locations].sort(() => Math.random() - 0.5);
  const result = [];
  for (let i = 0; i < count; i++) {
    result.push(pool[i % pool.length]);
  }
  return result;
}
