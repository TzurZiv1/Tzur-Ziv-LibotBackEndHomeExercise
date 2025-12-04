export const CACHE_TOTAL_BYTES = 10 * 1024 * 1024; // 10 MB budget

export const SMALL_TIER_FRACTION = 0.75;
export const BIG_TIER_FRACTION = 0.25;

export const SMALL_BLOCK_BYTES = 8 * 1024;
export const BIG_BLOCK_BYTES = 64 * 1024;

// How many accesses after an 8KB read we still consider a follow-up 64KB likely.
export const PREFETCH_WINDOW_ACCESSES = 500;
