import { FileReader } from './storage/FileReader';
import { HybridFileCache } from './cache/HybridFileCache';

async function main() {
  const fileReader = new FileReader('file.db');
  const cache = new HybridFileCache(fileReader);

  const buf8 = await cache.read(0, 8);
  const buf64 = await cache.read(0, 64);

  console.log('First bytes (8KB):', buf8.subarray(0, 16));
  console.log('First bytes (64KB):', buf64.subarray(0, 16));
}

main().catch(console.error);
