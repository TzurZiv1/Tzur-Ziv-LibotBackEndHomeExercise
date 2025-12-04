import Redis from "ioredis";
import express from "express";
import os from "os";

const app = express();
const port = 3000;
const redisPort = Number(process.env.REDIS_PORT) || 6379;
const redisHost = process.env.REDIS_HOST || "redis";

const redis = new Redis({
  port: redisPort,
  host: redisHost,
  retryStrategy: (times) => Math.min(times * 50, 2000),
});

let myId: number | null = null;
async function init() {
  try {
    myId = await redis.incr("client_id_counter");
    console.log(`Client started with ID: ${myId}`);

    app.listen(port, () => {
      console.log(`Server listening at http://localhost:${port}`);
    });
  } catch (error) {
    console.error("Error connecting to Redis:", error);
    process.exit(1);
  }
}

app.get("/health", (_req, res) => {
  if (myId === null) {
    res.status(503).send("starting");
    return;
  }
  res.json({ status: "ok", id: myId, host: os.hostname() });
});

app.get("/", async (_req, res) => {
  res.send(`
    <h1>Hello!</h1>
    <p>This is server number: <strong>${myId}</strong></p>
    <p>Container ID: ${os.hostname()}</p>
  `);
});

init();
