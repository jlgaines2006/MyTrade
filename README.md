# MyTrade

**MyTrade** is a sample real-time trading platform that allows multiple traders to view all trades across the desk and execute, amend, or cancel their own trades with live price streaming and real-time trade blotter synchronization.

## Features

- **Real-time Price Updates** — Live simulated market prices (`AAPL`, `MSFT`, `NVDA`, `TSLA`) streamed via Socket.IO.
- **Real-time Trade Blotter Synchronization** — Trades created, amended, or cancelled by any trader immediately reflect across all connected clients.
- **Trader Operations** — Create, amend, single-cancel, and bulk-cancel owned active trades.
- **Shared Desk Blotter with Server-Side Pagination & Sorting** — View all traders' trades with trader/status/side filters, direct page-number jump dropdown, and server-side sorting across all 10 data columns (including computed `Total = Quantity × Price`).
- **Ownership-Scoped Controls** — Every trader can inspect the full desk blotter, while only the owning trader can amend or cancel their own active trades.

## Tech Stack

- **Backend:** Node.js, TypeScript, Express.js, Socket.IO
- **Database:** MongoDB (official native Node.js driver)
- **Frontend:** React 19, TypeScript, Vite, Socket.IO Client
- **Containerization:** Docker & Docker Compose (Node 22 + Nginx + MongoDB 7)
- **API & Realtime Testing:** Postman REST & Socket.IO Collections

---

## Project Structure

```text
MyTrade/
├── README.md
├── docker-compose.yml              # Full-stack Docker Compose orchestration
├── .dockerignore
├── DockerBuildAndRunWin.bat        # Build & run via Docker Compose (Windows)
├── DockerBuildAndRunLinux.sh       # Build & run via Docker Compose (Linux)
├── DockerBuildAndRunMac.sh         # Build & run via Docker Compose (macOS)
├── BuildAndRunWin.bat              # Local native build & run (Windows)
├── BuildAndRunLinux.sh             # Local native build & run (Linux)
├── BuildAndRunMac.sh               # Local native build & run (macOS)
├── frontend/                       # React + TypeScript + Vite web application
├── backend/
│   ├── user-service/               # Authentication, profile & token validation (:8082)
│   ├── trader-service/             # Trade REST API + TradesRoom Socket.IO (:8081)
│   ├── price-update-service/       # Simulated market price broadcaster (:8080)
│   ├── backend-common/             # Shared room constants & numeric helpers
│   ├── backend-models/             # Shared TypeScript models (Trade, TradePage, Price, User, TokenValidationResult)
│   ├── backend-shared/             # Shared HTTP, Socket.IO, Crypto, Logging & Error middleware
│   └── test/postman/               # Automated Postman REST & Socket.IO test suites
└── database/
    ├── database-shared/            # MongoDB connection manager
    ├── seeder-service/             # Automatic index creation & sample data seeder
    └── trader-service/             # MongoDB repositories (TradeManager, UserManager)
```

---

## Architecture Decisions

1. **Three-Service Microservice Split**
   - **`user-service` (`:8082`)** owns user lookup, authentication (`POST /v1/users/authenticate`), and Bearer token validation (`POST /v1/users/validate`).
   - **`trader-service` (`:8081`)** owns trade CRUD, pagination, server-side sorting, and `TradesRoom` Socket.IO broadcasts, delegating Bearer token validation to `user-service`.
   - **`price-update-service` (`:8080`)** operates independently to generate and stream market price ticks over `PricesRoom`.
2. **Native MongoDB Driver with Typed Collections**
   - Uses the official `mongodb` Node.js driver (`db.collection<T>()`) rather than an ODM like Mongoose for lower overhead and explicit control over compound indexes, `ObjectId` handling, and aggregation pipelines (used for server-side sorting by computed `Total = quantity * price`).
3. **Write-Before-Publish Data Integrity**
   - `TradeDataService` broadcasts Socket.IO `CREATE`, `UPDATE`, and `CANCEL` events *only after* MongoDB confirms the write, publishing the persisted record as the event payload.
4. **Shared TypeScript Models & Shared Infrastructure**
   - Domain models in `backend/backend-models` are shared across backend services and imported as types by the React frontend (`frontend/src/models/trade.ts`), preventing API contract drift.
   - `HttpManager`, `SocketManager`, `CryptoManager`, and `LogManager` live in `backend/backend-shared` with constructor/factory injection (`ControllerLoader`, `RoomAuthorizationHandler`).
5. **Bearer-Token Identity Derivation**
   - Authenticated REST routes and `TradesRoom` Socket.IO joins derive the acting trader exclusively from the validated Bearer token rather than trusting client-supplied trader IDs.

---

## Installation Instructions

### Option A: Docker (Recommended)

- Install **Docker Desktop** (Windows/macOS) or **Docker Engine + Docker Compose plugin** (Linux).
- No local Node.js or MongoDB installation is required; `docker-compose.yml` provisions MongoDB 7, all three backend services, and the Nginx-served React frontend automatically.

### Option B: Local Native Development

- **Node.js** v20+ (v22 recommended)
- **MongoDB** 7+ running locally or remotely. 
- **If you will be running the services on your local, make sure you have a mongoDB instance running locally or remotely. If you don't have, drop me a note and I can send you an .env file which points to a remove MongoDB Atlas Server**
  
  

- Configure `.env` files (ignored by Git):
  - `backend/user-service/.env` (`MONGODB_URI`, `HTTPLISTENER_PORT=8082`, `ENCRYPTION_KEY`, `ENCRYPTION_IV`)
  - `backend/trader-service/.env` (`MONGODB_URI`, `HTTPLISTENER_PORT=8081`, `ENCRYPTION_KEY`, `ENCRYPTION_IV`, `USER_SERVICE_URL=http://localhost:8082`)
  - `backend/price-update-service/.env` (`MONGODB_URI`, `HTTPLISTENER_PORT=8080`, `PRICE_UPDATE_INTERVAL_MS=2000`)
  - `frontend/.env` (copy from `frontend/.env.example`)
- Note: `ENCRYPTION_KEY` and `ENCRYPTION_IV` must be 16 UTF-8 bytes and match between `user-service` and `trader-service`.

---

## How to Run the Application

### Option A: Docker Compose 

Use the OS launcher script (builds images, starts all containers, and opens `http://localhost:5173`):

- **Windows:**
  ```bat
  DockerBuildAndRunWin.bat
  ```
- **Linux:**
  ```bash
  chmod +x DockerBuildAndRunLinux.sh
  ./DockerBuildAndRunLinux.sh
  ```
- **macOS:**
  ```bash
  chmod +x DockerBuildAndRunMac.sh
  ./DockerBuildAndRunMac.sh
  ```

Or run Docker Compose directly:
```bash
docker compose up --build -d
# View logs:
docker compose logs -f
# Stop and remove containers:
docker compose down
```

### Option B: Local Native Scripts

- **Windows:** `BuildAndRunWin.bat`
- **Linux:** `chmod +x BuildAndRunLinux.sh && ./BuildAndRunLinux.sh`
- **macOS:** `chmod +x BuildAndRunMac.sh && ./BuildAndRunMac.sh`

### Service URLs & Demo Accounts

| Service | URL |
| --- | --- |
| Frontend (React Blotter) | http://localhost:5173 |
| Price Update Service | http://localhost:8080 |
| Trader Service | http://localhost:8081 |
| User Service | http://localhost:8082 |

On startup, `SeederService` automatically seeds 5 demo accounts and 1,000 sample trades:
- **Accounts:** `trader1@mytrade.com` through `trader5@mytrade.com`
- **Password:** `MyTradeDemo!2026`

---

## How to Run Tests

### Unit Tests (`node:test`)

Run all 34 backend unit tests (covering `user-service`, `trader-service`, `price-update-service`, `database`, and `backend-shared`) with zero external test framework dependencies:

```bash
# Cross-platform:
node backend/test/unit/run-tests.mjs

# Or via OS scripts:
# Windows:
RunUnitTestsWin.bat
# Linux:
chmod +x RunUnitTestsLinux.sh && ./RunUnitTestsLinux.sh
# macOS:
chmod +x RunUnitTestsMac.sh && ./RunUnitTestsMac.sh
```

### API & Real-Time Integration Tests (Postman)

Automated REST API and Socket.IO integration suites are located in `backend/test/postman/`.

1. Start all services (via Docker Compose or local scripts).
2. Run the full automated collection with **Postman CLI**:
   ```bash
   cd backend/test/postman
   postman collection run MyTrade.postman_collection.json -e MyTrade.local.postman_environment.json --no-report-events --timeout-request 15000
   ```
3. Or run only the focused Socket.IO integration suite:
   ```bash
   cd backend/test/postman
   postman collection run MyTrade.SocketIO.postman_collection.json -e MyTrade.local.postman_environment.json --no-report-events --timeout-request 15000
   ```

See `backend/test/postman/README.md` for details on interactive native Socket.IO testing in the Postman desktop client.

---

## Assumptions Made

- **Pre-provisioned / Seeded Accounts:** Traders authenticate using pre-seeded accounts (`trader1@mytrade.com`–`trader5@mytrade.com`).
- **Single-Desk Shared Visibility:** All authenticated traders are allowed to view every trade in the blotter (`GET /v1/trades/all` and `TradesRoom`), while write operations (amend/cancel) are enforced to the trade owner.
- **Disposable Development Database:** Automated Postman tests create and cancel sample trades against a development database; because trades are soft-cancelled (`status: "CANCELLED"`) rather than hard-deleted, cancelled test records remain in MongoDB.
- **Local Development Ports:** Default ports (`8080`, `8081`, `8082`, `5173`, `27017`) are available on the host machine.

---

## Trade-offs Accepted

- **In-Memory Token Store (`TokenDataService`):** Chosen over Redis for simplicity and zero extra infrastructure. Tokens expire after 30 minutes of sliding inactivity, and restarting `user-service` invalidates active sessions (users simply sign in again).
- **Single-Node Socket.IO Adapter:** Uses the default in-memory Socket.IO adapter rather than a Redis Pub/Sub adapter, which is ideal for single-instance deployment; scaling of `trader-service` or `price-update-service` would require adding `Redis`.
- **Simulated Price Feed:** `price-update-service` generates random prices for four equities (`AAPL`, `MSFT`, `NVDA`, `TSLA`) rather than connecting to a paid external market data feed.
- **Static Frontend Env Vars in Docker:** Vite embeds `VITE_*` URLs at build time (`http://localhost:8080/v1`, `:8081/v1`, `:8082/v1`) so the browser on the host connects directly to the exposed backend ports; deploying behind a reverse proxy or custom domain requires rebuilding with updated build args.
- **Soft Cancellation Only:** Trades transition from `ACTIVE` to `CANCELLED` to preserve an audit trail rather than supporting destructive deletion via HTTP.
