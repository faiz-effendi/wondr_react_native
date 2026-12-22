import type { Branch, Coordinates } from './branches';

export interface BranchResult {
  branch: Branch;
  /** Straight line from the user. Null while the location is unknown. */
  distanceKm: number | null;
}

const EARTH_RADIUS_KM = 6371;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** Straight-line distance over the earth's surface (haversine). */
export function distanceInKm(from: Coordinates, to: Coordinates): number {
  const latitude = toRadians(to.latitude - from.latitude);
  const longitude = toRadians(to.longitude - from.longitude);
  const a = Math.sin(latitude / 2) ** 2
    + Math.cos(toRadians(from.latitude)) * Math.cos(toRadians(to.latitude)) * Math.sin(longitude / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

/** "850 m", "1,2 km" or "25 km". */
export function formatDistance(distanceKm: number): string {
  const meters = Math.round(distanceKm * 100) * 10;
  if (meters < 1000) return `${meters} m`;
  return `${distanceKm < 10 ? distanceKm.toFixed(1).replace('.', ',') : Math.round(distanceKm)} km`;
}

/** The nearest branch first. Without the user's location the order stays as it is. */
export function nearestFirst(branches: Branch[], user: Coordinates | null): BranchResult[] {
  if (!user) return branches.map(branch => ({ branch, distanceKm: null }));
  return branches
    .map(branch => ({ branch, distanceKm: distanceInKm(user, branch) }))
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

/** Branches with every word of the query in their name or address. */
export function searchBranches(results: BranchResult[], query: string): BranchResult[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return results.filter(({ branch }) => {
    const text = `${branch.name} ${branch.address}`.toLowerCase();
    return words.every(word => text.includes(word));
  });
}
