import type { LocationSet } from "./types";

/**
 * Sample location set. These 3 use real equirectangular (2:1) panoramas hosted on
 * Wikimedia Commons — good enough to try the full game loop. Add more by dropping
 * files in /public/panoramas (see public/panoramas/README.txt) or linking more
 * Commons images. Sourcing: Wikimedia Commons "Category:360° panoramas with
 * equirectangular projection" — check that category on a file page before using
 * it; plenty of "panorama" uploads are wide-angle photos, not full spheres, and
 * will look stretched in PanoramaViewer.
 * See README.md "Building a location set" for details.
 */
export const DEFAULT_LOCATION_SET: LocationSet = {
  id: "world-landmarks",
  name: "World Landmarks",
  locations: [
    {
      id: "loc-1",
      lat: 48.8535,
      lng: 2.2892,
      panoramaUrl:
        "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d1/Pont_de_Bir-Hakeim_and_the_Eiffel_Tower%2C_April_2007.jpg/2000px-Pont_de_Bir-Hakeim_and_the_Eiffel_Tower%2C_April_2007.jpg",
      heading: 0,
      country: "France",
      label: "Paris — Pont de Bir-Hakeim",
    },
    {
      id: "loc-2",
      lat: 40.7527,
      lng: -73.9772,
      panoramaUrl:
        "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d9/Grand_Central_Terminal%2C_New_York%2C_USA_%2832731642928%29.jpg/2000px-Grand_Central_Terminal%2C_New_York%2C_USA_%2832731642928%29.jpg",
      heading: 0,
      country: "United States",
      label: "New York — Grand Central Terminal",
    },
    {
      id: "loc-3",
      lat: 35.72468,
      lng: 139.68639,
      panoramaUrl:
        "https://upload.wikimedia.org/wikipedia/commons/thumb/0/03/Memorial_for_Tokiwa-so_apartment_house.jpg/2000px-Memorial_for_Tokiwa-so_apartment_house.jpg",
      heading: 0,
      country: "Japan",
      label: "Tokyo — Tokiwa-sō memorial",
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
