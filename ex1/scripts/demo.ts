import { HybridFileCache } from "../src/cache/HybridFileCache";
import { FileReader } from "../src/storage/FileReader";
import { BlockSizeKB } from "../src/types/BlockTypes";

type ReadReq = { offset: number; sizeKB: BlockSizeKB; label?: string };

async function runDemo() {
  const reader = new FileReader("file.db");
  const cache = new HybridFileCache(reader);

  const BLOCK_8 = 8 * 1024;
  const BLOCK_64 = 64 * 1024;

  // A few hot offsets that usually follow 8KB with 64KB.
  const hotOffsets = [0, 64 * 1024, 128 * 1024];

  const requests: ReadReq[] = [];

  for (const base of hotOffsets) {
    for (let i = 0; i < 3; i++) {
      requests.push({ offset: base, sizeKB: 8, label: `hot-8 base=${base} iter=${i}` });
      requests.push({ offset: base, sizeKB: 64, label: `hot-64 base=${base} iter=${i}` });
    }
  }

  // Background noise: lots of random 8KB reads.
  for (let i = 0; i < 20; i++) {
    const randomOffset = (Math.floor(Math.random() * 200) * BLOCK_8) % (2 * 1024 * 1024);
    requests.push({ offset: randomOffset, sizeKB: 8, label: `noise-${i}` });
  }

  requests.sort(() => Math.random() - 0.5);

  for (const [index, req] of requests.entries()) {
    const before = Date.now();
    const buf = await cache.read(req.offset, req.sizeKB);
    const after = Date.now();

    console.log(
      `#${index.toString().padStart(2, "0")} ` +
        `[${req.label ?? ""}] offset=${req.offset} size=${req.sizeKB}KB ` +
        `len=${buf.length} time=${after - before}ms`
    );
  }

  console.log(cache.getStats());
  console.log("demo finished");
}

runDemo().catch(console.error);
