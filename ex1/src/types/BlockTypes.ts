import { Buffer } from "buffer";

export type BlockSizeKB = 8 | 64;

export interface CacheBlock {
  offset: number;
  sizeKB: BlockSizeKB;
  buffer: Buffer;
  freq: number;
  lastAccess: number;
}
