import { Buffer } from "buffer";
import {
  BIG_BLOCK_BYTES,
  BIG_TIER_FRACTION,
  CACHE_TOTAL_BYTES,
  PREFETCH_WINDOW_ACCESSES,
  SMALL_BLOCK_BYTES,
  SMALL_TIER_FRACTION,
} from "../config/cacheConfig";
import { FileReader } from "../storage/FileReader";
import { BlockSizeKB, CacheBlock } from "../types/BlockTypes";
import { CacheTier } from "./CacheTier";
import { LruLfuPolicy } from "../policy/EvictionPolicy";

// Two-tier cache:
// - Small tier holds 8KB blocks
// - Big tier holds 64KB blocks and can serve 8KB responses by slicing
// Eviction is a simple LRU + LFU blend to keep both recent and frequent blocks.
export class HybridFileCache {
  private smallTier: CacheTier;
  private bigTier: CacheTier;
  private clock = 0;

  // Track when we last saw an 8KB read for an offset, to decide on prefetch.
  private last8Access = new Map<number, number>();
  // Offsets that consistently see a follow-up 64KB read soon after an 8KB read.
  private alwaysPrefetch64 = new Set<number>();

  private stats = {
    hit_small: 0,
    hit_big: 0,
    miss_small: 0,
    miss_big: 0,
  };

  constructor(private fileReader: FileReader) {
    this.smallTier = new CacheTier(
      CACHE_TOTAL_BYTES * SMALL_TIER_FRACTION,
      SMALL_BLOCK_BYTES,
      new LruLfuPolicy()
    );
    this.bigTier = new CacheTier(
      CACHE_TOTAL_BYTES * BIG_TIER_FRACTION,
      BIG_BLOCK_BYTES,
      new LruLfuPolicy()
    );
  }

  async read(offset: number, sizeKB: BlockSizeKB): Promise<Buffer> {
    this.clock += 1;

    if (sizeKB === 64) {
      const hit = this.bigTier.get(offset, this.clock);
      if (hit) {
        this.stats.hit_big++;
        return hit.buffer;
      }
      return this.fetch64(offset);
    }

    // 8KB path
    const smallHit = this.smallTier.get(offset, this.clock);
    if (smallHit) {
      this.stats.hit_small++;
      this.last8Access.set(offset, this.clock);
      return smallHit.buffer;
    }

    const bigHit = this.bigTier.get(offset, this.clock);
    if (bigHit) {
      this.stats.hit_big++;
      this.last8Access.set(offset, this.clock);
      return bigHit.buffer.subarray(0, SMALL_BLOCK_BYTES);
    }

    const shouldPrefetch = this.shouldPrefetch64(offset);
    if (shouldPrefetch) {
      return this.fetch64(offset, { returnFirst8KB: true });
    }
    return this.fetch8(offset);
  }

  private shouldPrefetch64(offset: number): boolean {
    if (this.alwaysPrefetch64.has(offset)) return true;
    const last8 = this.last8Access.get(offset);
    if (last8 === undefined) return false;
    return this.clock - last8 <= PREFETCH_WINDOW_ACCESSES;
  }

  private async fetch8(offset: number): Promise<Buffer> {
    const buffer = await this.fileReader.read(offset, 8);
    const block: CacheBlock = {
      offset,
      sizeKB: 8,
      buffer,
      freq: 0,
      lastAccess: this.clock,
    };
    this.smallTier.insert(block, this.clock);
    this.last8Access.set(offset, this.clock);
    this.stats.miss_small++;
    return buffer;
  }

  private async fetch64(
    offset: number,
    options: { returnFirst8KB?: boolean } = {}
  ): Promise<Buffer> {
    const buffer = await this.fileReader.read(offset, 64);

    // If a small block exists, replace it with the bigger one.
    this.smallTier.remove(offset);

    const block: CacheBlock = {
      offset,
      sizeKB: 64,
      buffer,
      freq: 0,
      lastAccess: this.clock,
    };
    this.bigTier.insert(block, this.clock);
    this.stats.miss_big++;

    this.maybeMarkAlwaysPrefetch(offset);

    if (options.returnFirst8KB) {
      this.last8Access.set(offset, this.clock);
      return buffer.subarray(0, SMALL_BLOCK_BYTES);
    }

    return buffer;
  }

  private maybeMarkAlwaysPrefetch(offset: number): void {
    const last8 = this.last8Access.get(offset);
    if (last8 && this.clock - last8 <= PREFETCH_WINDOW_ACCESSES) {
      this.alwaysPrefetch64.add(offset);
    }
  }

  getStats() {
    return this.stats;
  }
}
