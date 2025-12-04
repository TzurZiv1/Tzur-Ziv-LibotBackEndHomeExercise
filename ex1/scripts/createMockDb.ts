import { promises as fs } from 'fs';

async function createMockDb(path: string, sizeBytes: number) {
  const buf = Buffer.alloc(sizeBytes);

  // סתם דוגמה – אפשר גם Math.random, זה לא באמת משנה
  for (let i = 0; i < sizeBytes; i++) {
    buf[i] = i % 256;
  }

  await fs.writeFile(path, buf);
  console.log(`Created mock db at ${path}, size=${sizeBytes} bytes`);
}

createMockDb('file.db', 2 * 1024 * 1024) // 2MB
  .catch(console.error);
