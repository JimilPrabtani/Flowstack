# Run the website on your own PC (Windows, no AWS cost)

This runs the **Atelier storefront** demo site (`projects/boutique-microservices`)
fully on your laptop using Docker. Nothing is uploaded anywhere.

## What you need, once

- **Docker Desktop** installed and running
  <https://www.docker.com/products/docker-desktop/>
  (the start script will try to open it for you if it is not running)
- Node.js 22+ is optional and runs the smoke test.
- Git (only if you clone/update the repo)

## Easiest way — double-click

1. Double-click **`start-local.bat`** in this folder.
2. Wait. First run builds images (3–5 minutes). Later runs take seconds.
3. Your browser opens at **<http://localhost:3000>**.

To stop it, double-click **`stop-local.bat`**. Your local data
(registered accounts, orders) is kept for next time.

## Same thing from PowerShell

```powershell
# from the repo root
.\scripts\start-local.ps1 -OpenBrowser
# full reset (deletes the local database):
.\scripts\start-local.ps1 -Reset

.\scripts\stop-local.ps1            # stop, keep data
.\scripts\stop-local.ps1 -Reset     # stop and delete local data
```

## What the start script does for you

1. Checks Docker is installed; starts Docker Desktop if found, then waits.
2. Creates `projects/boutique-microservices/.env` with strong random
   secrets if it is missing or still contains `CHANGE_ME` placeholders
   (via the existing `scripts/setup-local-env.ps1`). You never type passwords.
3. Builds the storefront and APIs in Docker, starts all services, and waits for readiness.
4. Prints the local URLs when the stack is ready.

## URLs once it is running

| URL | What |
|-----|------|
| <http://localhost:3000> | Store home / shop |
| <http://localhost:3000/register> | Create an account (password 12+ characters) |
| <http://localhost:3000/shop> | Shop |
| <http://localhost:3000/products> | Product catalogue |
| <http://localhost:3000/wishlist> | Saved pieces |
| <http://localhost:3000/help> | Shipping, returns, sizing, FAQ, contact |
| <http://localhost:3000/about> | Brand page |
| http://localhost:3001/healthz | API gateway health (`{"status":"ok"}`) |
| <http://localhost:3007/d/boutique-microservices/boutique-microservices> | Boutique Microservices dashboard. Sign in with `admin` and `GRAFANA_ADMIN_PASSWORD` from `.env`. |
| <http://localhost:9090> | Prometheus |

There is no ready-made login. Register at `/register` first.

## Everyday commands (manual equivalent)

```powershell
cd projects\boutique-microservices
docker compose ps
docker compose logs -f            # follow logs, Ctrl+C to exit
docker compose restart auth       # restart one service
docker compose down               # stop, keep data
docker compose down -v            # stop, DELETE local database (full reset)
docker compose up --build --wait # start or rebuild after code changes
```

### Verify the demo

Register, add a catalog product to your bag, place a demo order, and open **My orders**. From the repository root, run `node scripts/smoke-local.mjs` to verify the stack automatically. The smoke test creates a synthetic account and an unpaid order in the running local database.

## If something goes wrong

| Symptom | Fix |
|---------|-----|
| Docker Desktop not running / whale icon moving | Open Docker Desktop, wait for it to settle, re-run `start-local.bat` |
| `required variable … is missing` / placeholder secrets | Delete `.env` or re-run `.\scripts\setup-local-env.ps1 -Force` |
| Blank page at :3000 | Run `docker compose up --build --wait` from `projects/boutique-microservices` and check `docker compose logs frontend gateway`. |
| Port 3000 already in use | Stop the other program, or change the `3000:8080` mapping in `docker-compose.yml` |
| 500 error on login/register (old database) | Full reset: `.\scripts\stop-local.ps1 -Reset` then start again |
| `429 Too Many Requests` on login | Rate limit (5 failures / 15 min) — wait a bit |

Full original runbook: see the “Run Locally (Docker)” section in
[README.md](README.md).
