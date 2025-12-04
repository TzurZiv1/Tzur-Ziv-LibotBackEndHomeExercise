import { CacheBlock } from "../types/BlockTypes";
import { EvictionPolicy } from "../policy/EvictionPolicy";

// One cache tier that holds fixed-size blocks and evicts using the provided policy.
export class CacheTier {
  private blocks = new Map<number, CacheBlock>();
  private currentBytes = 0;

  constructor(
    private readonly maxBytes: number,
    private readonly blockSizeBytes: number,
    private readonly policy: EvictionPolicy
  ) {}

  get sizeBytes(): number {
    return this.currentBytes;
  }

  get(offset: number, now: number): CacheBlock | undefined {
    const block = this.blocks.get(offset);
    if (!block) return undefined;
    this.policy.onAccess(block, now);
    return block;
  } 

  insert(block: CacheBlock, now: number): void {
    // Replace existing entry if present
     if (this.blocks.has(block.offset)) {
      this.currentBytes -= this.blockSizeBytes;
      this.blocks.delete(block.offset);
    }

    this.ensureCapacity(now);
    this.blocks.set(block.offset, block);
    this.currentBytes += this.blockSizeBytes;
    this.policy.onAccess(block, now);
  }

  remove(offset: number): void {
    if (this.blocks.delete(offset)) {
      this.currentBytes -= this.blockSizeBytes;
    }
  }

  private ensureCapacity(now: number): void {
    while (
      this.currentBytes + this.blockSizeBytes > this.maxBytes &&
      this.blocks.size > 0
    ) {
      const victim = this.policy.chooseVictim(this.blocks.values(), now);
      if (!victim) break;
      this.blocks.delete(victim.offset);
      this.currentBytes -= this.blockSizeBytes;
    }
  }
}
