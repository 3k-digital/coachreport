/**
 * Schema version of the IndexedDB (spec 10.1). In its own module without imports, so the build
 * (build/release-info.ts) can read it without loading the database code and its test hooks.
 */
export const SCHEMA_VERSION = 1;
