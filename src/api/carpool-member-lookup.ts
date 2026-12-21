import * as sdk from "@lancerlogin/module-sdk/api";
import type { D1Database } from "@lancerlogin/module-sdk/api";

type TypedIdentity = { id: string; externalId: string; firstName: string; lastName: string; email: string | null };
type CoreTypedLookup = (db: D1Database, installationId: string, typedIds: readonly string[]) => Promise<Map<string, TypedIdentity>>;
/** Core takes at most this many typed IDs per call. */
const lookupLimit = 500;

/**
 * Core's lookup by typed member ID (module SDK 1.19.0), or undefined on an older Core. Read at run time rather than
 * imported by name, so Carpool still composes into a Core whose SDK does not have it yet.
 */
export function coreTypedLookup(): CoreTypedLookup | undefined {
  const lookup = (sdk as Record<string, unknown>).activeRosterIdentitiesByTypedIds;
  return typeof lookup === "function" ? lookup as CoreTypedLookup : undefined;
}

/**
 * Add the members that typed member IDs missing from `byLowerId` (active members by their current ID in lower case) name
 * through Core's lookup: an ID a member had before an Admin changed it (LancerLogin's former IDs). A member who holds an
 * ID now always wins, so only IDs the map does not have are looked up. On an older Core the map is returned unchanged.
 * One D1 batch per 500 missing IDs.
 */
export async function withFormerIds<T>(db: D1Database, installationId: string, byLowerId: Map<string, T>, typedIds: readonly (string | null | undefined)[], value: (member: TypedIdentity) => T): Promise<Map<string, T>> {
  const lookup = coreTypedLookup(); if (!lookup) return byLowerId;
  const missing = [...new Set(typedIds.flatMap((typed) => typeof typed === "string" && typed.trim() && !byLowerId.has(typed.toLocaleLowerCase()) ? [typed] : []))];
  for (let start = 0; start < missing.length; start += lookupLimit) {
    const found = await lookup(db, installationId, missing.slice(start, start + lookupLimit));
    for (const [typed, member] of found) if (!byLowerId.has(typed.toLocaleLowerCase())) byLowerId.set(typed.toLocaleLowerCase(), value(member));
  }
  return byLowerId;
}
