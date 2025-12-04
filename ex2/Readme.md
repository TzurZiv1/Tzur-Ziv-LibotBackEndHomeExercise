Exercise 2 – multi-container web (plain notes)

My understanding of the problem

- Need N web servers, each showing the order it became ready (1..N).
- One hostname/port should fan out across all servers.

What I built (and why)

- Redis: keeps one counter, each web instance grabs the next number when it’s actually ready. Simple, consistent ordering.
- NGINX: fronts the web tier and round-robins traffic so `http://localhost/` hits all servers.
- Compose scaling: `--scale web=N` lets you pick N at runtime—no hardcoded server1/server2.

How to run

- From `ex2/`: `docker compose up --build --scale web=N` (pick any N).
- Browse: `http://localhost/` (NGINX on port 80).
- Check status/logs: `docker compose ps` and `docker compose logs -f web nginx`.

What’s inside

- `docker-compose.yaml`: `web` (builds from `src/dockerfile`), `redis`, `nginx`.
- `src/index.ts`: Express app that waits for Redis, increments the counter, serves the ID + hostname.
- `src/dockerfile`: builds the TS app and runs it.
- `nginx/nginx.conf`: load-balances `web:3000` using upstream srever.

Trade-offs and choices

- Redis for shared cache between few services.
- Nginx is simple and easy.

If I had more time

- Add helth checks for services and reddis.
