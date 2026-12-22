import { queryOptions } from '@tanstack/react-query';
import { branches } from './branches';
import { findUserLocation } from './userLocation';

/** Branches hardly ever change. */
const BRANCHES_STALE_MS = 24 * 60 * 60_000;
/** The user moves, but not far in this time. */
const LOCATION_STALE_MS = 60_000;

export const branchKeys = { all: ['branches'] as const };

/** All branches. They are in a local file for now: with an API, only `queryFn` changes. */
export const branchListOptions = () =>
  queryOptions({
    queryKey: [...branchKeys.all, 'list'],
    queryFn: async () => branches,
    staleTime: BRANCHES_STALE_MS,
    gcTime: BRANCHES_STALE_MS,
  });

/**
 * Where the user is, asking for permission first. A refusal is an error, so it is not cached: the next visit tries again.
 * Kept in memory only, and dropped 5 minutes after the map closes (the default `gcTime`) or when the session ends.
 */
export const userLocationOptions = () =>
  queryOptions({
    queryKey: [...branchKeys.all, 'userLocation'],
    queryFn: () => findUserLocation(LOCATION_STALE_MS),
    staleTime: LOCATION_STALE_MS,
  });
