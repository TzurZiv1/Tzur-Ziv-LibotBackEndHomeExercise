Exercise 1 – cache design

My understanding of the problem

- Reads come in 8KB or 64KB chunks. Lots of 8KB noise; some offsets are “hot” so come a lot.
- For some offsets, an 8KB read is allways followed by a 64KB read from the same place.
- Hot offsets can change over time, so the cache must react, not get stuck on old "hot" offest and learn the new "hot".
- Goal: best hit rate within ~10MB, avoid O(n) scans.

What I built (and why)

- Two tiers cache: 8KB tier for the noisy small reads, 64KB tier for the valuable hot regions. This keeps noise from evicting big wins.
- Eviction: a simple LRU+LFU policy blend. Recent hits matter (recency), but true hotsets stick (frequency). Pure LRU or pure LFU alone would miss that balance.
- Prefetch rule: if an offset shows 8KB then soon 64KB, I start fetching 64KB there and serve the first 8KB slice from it. This bumps hit rate on the common pattern.
- Files: `HybridFileCache` (flow + prefetch), `CacheTier` (per-size store + eviction), `LruLfuPolicy` (scoring), `cacheConfig` (sizes).

How it works (quick flow)

- 64KB request: try big tier, on miss read 64KB, drop matching 8KB, store 64KB, return.
- 8KB request: try small tier, else slice from 64KB if present. On miss, choose 8KB read vs 64KB prefetch based on recent history for that offset.
- Every access updates recency/frequency; eviction picks the worst-scoring block in that tier.

Trade-offs and choices

- Two tiers vs one: avoids 8KB noise filling the 64KB tier; keeps the big tier high-value.
- LRU+LFU vs one or the other: balances shifting hotsets (LRU) with steady heat (LFU) without heavy math.
- Prefetch window: small, so we only pay for 64KB when the pattern is likely.

If I had more time

- Add hit/miss metrics per tier and tune the weights/window from real traces.
- Add aging/epoching to LFU to decay old hotsets more gracefully.
- Background warming for known hot offsets; optional resizing of tier ratios.

What extra info would change the design

- Real access traces (to tune window and weights).
- Memory budget flexibility (might grow the big tier).
- Tolerance for latency spikes (to decide how aggressive prefetch should be).
