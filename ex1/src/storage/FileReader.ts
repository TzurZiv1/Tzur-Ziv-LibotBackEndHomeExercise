import { promises as fs } from "fs";
import { BlockSizeKB } from "../types/BlockTypes";
import { SMALL_BLOCK_BYTES, BIG_BLOCK_BYTES } from "../config/cacheConfig";

export class FileReader {
  private handlePromise: Promise<fs.FileHandle>;

  constructor(private filePath: string) {
    this.handlePromise = fs.open(filePath, 'r');
  }

  async read(offset: number, sizeKB: BlockSizeKB): Promise<Buffer> {
    const sizeBytes = sizeKB === 8 ? SMALL_BLOCK_BYTES : BIG_BLOCK_BYTES;
    const buffer = Buffer.allocUnsafe(sizeBytes);
    const handle = await this.handlePromise;
    await handle.read(buffer, 0, sizeBytes, offset);
    return buffer;
  }
}
