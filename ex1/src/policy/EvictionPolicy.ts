import { CacheBlock } from "../types/BlockTypes";

export interface EvictionPolicy {
  onAccess(block: CacheBlock, now: number): void;
  chooseVictim(blocks: Iterable<CacheBlock>, now: number): CacheBlock | null;
}

// Simple hybrid: mostly LRU, with a small reward for frequency.
export class LruLfuPolicy implements EvictionPolicy {
  constructor(
    private recencyWeight = 0.7,
    private frequencyWeight = 0.3
  ) {}

  onAccess(block: CacheBlock, now: number): void {
    block.lastAccess = now;
    block.freq += 1;
  }

  private score(block: CacheBlock, now: number): number {
    const age = Math.max(0, now - block.lastAccess);
    return this.recencyWeight * age - this.frequencyWeight * block.freq;
  }

  chooseVictim(blocks: Iterable<CacheBlock>, now: number): CacheBlock | null {
    let worst: CacheBlock | null = null;
    let worstScore = -Infinity;

    for (const block of blocks) {
      const score = this.score(block, now);
      if (worst === null || score > worstScore) {
        worst = block;
        worstScore = score;
      }
    }

    return worst;
  }
}
