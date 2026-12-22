
# MyTrade Documentation

## Introduction

**MyTrade** is a sample real-time trading platform that allows multiple traders to view all trades across the desk and execute or manage their own trades.

Created by James Larry Gaines II as a take-home exercise. 


### Build & Run

#### 1. Easy way to run

You can run any of the following :
```bash
# Windows:
BuildAndRunWin.bat
# WSL / Linux:
BuildAndRunLinux.sh
# macOS:
BuildAndRunMac.sh
```


Each service has its own scripts for Windows, Linux and macOS. This is to easily test locally if you don't have docker installed.
Before the whole system was dockerized, it was tested by me locally on a windows machine.

Or do the following below

#### 1. Start User Service
```bash
cd backend/user-service
npm install
# Windows:
npm run build-win-user-service && npm run start-win-user-service
# WSL / Linux:
npm run build-user-service && npm run start-user-service
# macOS:
npm run build-mac-user-service && npm run start-mac-user-service
```

#### 2. Start Price Update Service
```bash
cd backend/price-update-service
npm install
# Windows:
npm run build-win-price-update && npm run start-win-price-update
# WSL / Linux:
npm run build-price-update && npm run start-price-update
# macOS:
npm run build-mac-price-update && npm run start-mac-price-update
```

#### 3. Start Trader Service
```bash
cd backend/trader-service
npm install
# Windows:
npm run build-win-trader-service && npm run start-win-trader-service
# WSL / Linux:
npm run build-trader-service && npm run start-trader-service
# macOS:
npm run build-mac-trader-service && npm run start-mac-trader-service
```

#### 4. Start Frontend
```bash
cd frontend
npm install
npm run dev
```

---

## Demo Accounts

When `trader-service` starts, `SeederService` seeds 5 sample trader accounts and 1,000 trades automatically:

- **Emails:** `trader1@mytrade.com` through `trader5@mytrade.com`
- **Password:** `MyTradeDemo!2026`
```


### Key Features

- **Real-time Price Updates** — Live simulated market prices streamed to all connected clients.
- **Real-time Trade Blotter Synchronization** — Trades created, amended, or cancelled by any trader immediately reflect across all connected sessions.
- **Trader Functionality**:
  - **Create Trade** — Place new `BUY` or `SELL` trades with live market price pre-fill.
  - **Amend Trade** — Update active trades owned by the logged-in trader.
  - **Cancel Trade** — Cancel individual active trades or bulk-cancel multiple selected trades.
  - **View & Filter Trades** — Paginated blotter showing all traders' trades with filters by status (`ACTIVE`, `CANCELLED`) and side (`BUY`, `SELL`).
- **Centralized User & Token Management** — Dedicated `user-service` handles account lifecycle, authentication, and Bearer token validation for other services.
- **Ownership-Scoped Controls** — All traders can view every trade on the grid, while only the owning trader can amend or cancel their own active trades.

### Tech Stack

1. **TypeScript** on the backend (Node.js)
2. **Socket.IO** for real-time price and trade updates
3. **Express.js** for REST API endpoints
4. **MongoDB** for persistent storage
5. **React + TypeScript (Vite)** for the frontend
   
IDE used is Jetbrains Webstorm.

---

## Architecture Overview

Architecture design is shown on Architecture.png

MyTrade is structured as a multi-service application composed of a React frontend, three Node.js backend microservices, shared backend libraries, and a MongoDB data access layer:

```text
MyTrade/
├── frontend/                   # React + TypeScript + Vite web application
├── backend/
│   ├── user-service/           # User accounts, authentication & token validation (port 8082)
│   ├── trader-service/         # Trade REST API + real-time Socket.IO blotter (port 8081)
│   ├── price-update-service/   # Real-time simulated market price broadcaster (port 8080)
│   ├── backend-common/         # Shared constants (Socket.IO room names) & numeric helpers
│   ├── backend-models/         # Shared TypeScript models (Trade, TradePage, Price, User, TokenValidationResult)
│   ├── backend-shared/         # Shared infrastructure (HTTP, Socket.IO, Crypto, Logging, Error handling)
│   └── test/postman/           # Postman REST & native Socket.IO test collections
└── database/
    ├── database-shared/        # MongoDB connection manager
    ├── seeder-service/         # Automatic database index & sample data seeder
    └── trader-service/         # MongoDB repositories (TradeManager, UserManager)
```

### Design Philosophy

Instead of duplicating code and logic between services or creating a single service for all, we've designed a three-service architecture (`user-service`, `trader-service`, and `price-update-service`) to ensure a clean separation of concerns and maintainability. Each service has a specific role:

- **`user-service`** handles user authentication and authorization.
- **`trader-service`** manages trades and provides real-time trade updates via Socket.IO.
- **`price-update-service`** broadcasts simulated market prices in real-time. This service randomly generates prices to simulate market conditions.

This design promotes modularity, scalability, and ease of maintenance.


### Inter-Service Communication

- The **Frontend** authenticates against **`user-service`** (`:8082`), executes/fetches trades and joins `TradesRoom` on **`trader-service`** (`:8081`), and subscribes to `PricesRoom` on **`price-update-service`** (`:8080`).
  
- **`trader-service`** validates Bearer tokens (for both REST endpoints and `TradesRoom` Socket.IO room authorization) by calling **`user-service`** (`POST /v1/users/validate` via `USER_SERVICE_URL`).
  
We included Bearer Token validation in **`trader-service`** to ensure secure access to trade-related endpoints and Socket.IO rooms.

---

## Components

### 1. Frontend (`frontend/`)

Built with React 19, TypeScript, and Vite.

- **Pages**
  - `BlotterPage` (`src/pages/BlotterPage.tsx`) — Main trading workspace managing trade pagination, filters, live Socket.IO subscriptions, modal state, row-flash highlights, and toast notifications.
- **UI Components** (`src/components/`)
  - `LoginPage` — Authenticates traders via email and password and stores the session token in `sessionStorage`.
  - `Header` — Displays application branding, live connection indicators for the Trades and Prices sockets, logged-in trader info, and logout control.
  - `PriceTicker` — Displays live streaming market prices for tracked symbols (`AAPL`, `MSFT`, `NVDA`, `TSLA`).
  - `TradeSummary` — KPI summary cards calculated from the current blotter view (total trades, active count, notional/volume metrics).
  - `TradeTable` — Paginated trade blotter displaying all traders' trades, status/side filters, `You` ownership badges, single/bulk cancel controls, and Amend/Cancel row actions for owned active trades.
  - `TradeFormModal` — Modal form for creating new trades or amending existing active trades, with live price lookup.
- **Services** (`src/services/`)
  - `apiUserServiceClient` — HTTP client for `user-service` (`VITE_USER_API_URL`).
  - `apiClient` — HTTP client for `trader-service` (`VITE_TRADER_API_URL`).
  - `authService` — User login (`/v1/users/authenticate`) and profile lookup (`/v1/users`) via `user-service`.
  - `tradeService` — Trade CRUD and cancellation API calls (`/v1/trades/*`) via `trader-service`.
  - `socketService` — Manages Socket.IO connections to `TradesRoom` (authenticated) and `PricesRoom`.
    
Whe created the initial template of the Front-end using Anti-Gravity. We then modified it to interact with the backend.

### 2. User Service (`backend/user-service/`)

The user service handles user accounts, authentication, and token lifecycle management. It was initially built as part of the Trader Service, however I decided to split it out into its own service to allow for easier scaling and maintenance.

Runs on port `8082` by default and owns user accounts, authentication, and token lifecycle management.

- **Server Entry Point** (`user.server.ts`) — Connects to MongoDB, initializes encryption (`CryptoManager`) and `UserController`, and starts the Express HTTP listener.
- **Controller** (`controllers/user.controller.ts`) — Exposes account creation, profile lookup, account deletion, authentication, and token validation endpoints.
- **Services** (`services/`)
  - `UserDataService` — Handles account creation, credential verification, profile retrieval, account deletion, and token validation.
  - `TokenDataService` — In-memory token store with sliding 30-minute inactivity expiration and optional expiry refresh.

### 3. Trader Service (`backend/trader-service/`)

The trader service handles trade persistence, querying, and real-time trade broadcasting.

Runs on port `8081` by default and handles trade persistence, querying, and real-time trade broadcasting.

- **Server Entry Point** (`trader.server.ts`) — Connects to MongoDB, triggers database seeding (`SeederService`), configures async Socket.IO room authorization for `TradesRoom` (delegated to `user-service`), and mounts `TraderController`.
- **Controller** (`controllers/trader.controller.ts`) — Exposes REST endpoints for querying, creating, amending, and cancelling trades.
- **Service** (`services/trade.data.service.ts`) — Coordinates trade persistence with `TradeManager`, validates tokens against `user-service`, and publishes `CREATE`, `UPDATE`, and `CANCEL` events to `TradesRoom`.

### 4. Price Update Service (`backend/price-update-service/`)

The price update service generates simulated live market prices and broadcasts them to connected clients. It is the first service built, reason why it runs on port 8080. The rest of the services used this as a template design for coding, to standardize how it was written.

Runs on port `8080` by default and streams simulated live market prices.

- **Server Entry Point** (`price-update.server.ts`) — Starts the HTTP/Socket.IO listener and launches periodic price generation.
- **Price Data Service** (`services/price.data.service.ts`) — Generates periodic price ticks (configurable via `PRICE_UPDATE_INTERVAL_MS`), sends initial snapshots when clients join `PricesRoom`, and broadcasts `NEW` / `UPDATE` events.

### 5. Shared Backend Modules (`backend/backend-common/`, `backend-models/`, `backend-shared/`)

- **`backend-common`** — `RoomConstants` (`TradesRoom`, `PricesRoom`) and numeric utilities.
- **`backend-models`** — Shared TypeScript domain models: `Trade`, `TradePage`, `Price`, `User`, and `TokenValidationResult`.
- **`backend-shared`**
  - `HttpManager` — Singleton Express server setup with CORS and JSON body parsing.
  - `SocketManager` — Singleton Socket.IO manager supporting optional async room authorization callbacks and room-scoped publishing.
  - `CryptoManager` — AES encryption/decryption for user credentials.
  - `LogManager` — Winston daily-rotating file and console logger.
  - `errorHandler` — Global Express error-handling middleware.

### 6. Database Layer (`database/`)

- **`MongoDBManager`** (`database-shared/mongodb.manager.ts`) — Manages the MongoDB client connection to the `MyTrades` database.
- **`TradeManager`** (`trader-service/trade-manager.ts`) — Trade CRUD, single/bulk cancellation, and paginated queries sorted newest-first (`{ updatedAt: -1, _id: -1 }`).
- **`UserManager`** (`trader-service/user-manager.ts`) — User persistence and credential verification.
- **`SeederService`** (`seeder-service/seeder.service.ts`) — Idempotently creates collection indexes, 5 demo trader accounts, and 1,000 sample trades on startup.

### 7. Integration Testing (`backend/test/postman/`)

Contains Postman collections and environment files for testing both the REST API endpoints and native Socket.IO events (`TradesRoom` and `PricesRoom`).

To test using postman :

Make sure that MongoDB URl on .env files are pointed to the correct MongoDB Database. You don't need to create the collections as this will be auto-created.


Import `MyTrade.postman_collection.json` and
`MyTrade.local.postman_environment.json` into Postman, and select the
`MyTrade - Local` environment.

| Service | HTTP URL | Socket.IO URL |
| --- | --- | --- |
| Trader Service | http://localhost:8081 | ws://localhost:8081 |
| Price Update Service | http://localhost:8080 | ws://localhost:8080 |
| User Service | http://localhost:8082 | None |

Update the environment URLs if the service ports differ. Base URLs contain
only the origin. Trader and User Service HTTP requests explicitly include
`/v1`, while Socket.IO continues to use the root connection and
`/socket.io/` transport path.

## Run the automated collection

Start User Service, Trader Service and Price Update Service against a disposable development database, then run the
entire collection in order. User Service exposes `POST /v1/users/authenticate`, `POST /v1/users/validate`, and
`GET /v1/users` (account creation and deletion are not exposed), so the collection authenticates using a seeded
development account (`testUserEmail` / `testUserPassword`, defaulting to `trader1@mytrade.com` / `MyTradeDemo!2026`),
tests the trade operations (including server-side sorting via `sortBy` and `sortDir`), checks Socket.IO messages and price updates, and cancels the created test trades.

The User Service tests call `POST /v1/users/validate` to verify valid,
unknown, missing and invalid-refresh tokens, check the returned expiry and user ID,
and ensure `refreshExpiry=false` preserves the existing expiry.

The current HTTP API supports trade cancellation but does not expose a
trade deletion endpoint. Cancelled test trade records therefore remain in the
development database. Authentication tokens are held in collection variables
during the run and cleared when the Trader Socket.IO session closes.

To run with Postman CLI from this directory:

~~~bash
postman collection run MyTrade.postman_collection.json -e MyTrade.local.postman_environment.json --no-report-events --timeout-request 15000
~~~

For only the Socket.IO integration tests, import
`MyTrade.SocketIO.postman_collection.json` with the same local environment,
or run:

~~~bash
postman collection run MyTrade.SocketIO.postman_collection.json -e MyTrade.local.postman_environment.json --no-report-events --timeout-request 15000
~~~

The Socket.IO test folders establish real Engine.IO v4 polling sessions,
connect to the Socket.IO namespace, join the logical rooms, and assert the
received event payloads. Polling tests respond to heartbeat pings when
necessary, and both sessions are closed at the end of their folders.

## Interactive Socket.IO testing in Postman

The native Postman v3 collection is inside
`MyTrade.SocketIO/postman/collections/MyTrade Native Socket.IO`.
It contains exactly two native Socket.IO requests with saved join/leave
messages and event listeners.

Authenticate through User Service using the existing HTTP collection and copy the returned token
into the native collection's local `socketAuthToken` variable. Open Trader
Socket.IO, connect, and send the saved Join TradesRoom with Token message.
Send the existing REST Create Trade, Update Trade and Cancel Trade requests
while the socket is connected. Open Price Socket.IO, connect, and send Join
PricesRoom to observe live price updates. The optional HTTP trigger request
templates are kept separately under `MyTrade.SocketIO/http-trigger-requests`.

The existing v2.1 JSON collection and the focused Socket.IO JSON collection
remain available for automated checks using actual Socket.IO HTTP polling.

For native Socket.IO requests, select **New > Socket.IO** in the Postman desktop
client. The following requests can be saved into an interactive collection.

### Price Update Service

1. Connect to the price Socket.IO URL in the environment (port 8080 by default).
2. Add listeners for `UPDATE`, `NEW`, and `error` in the Events tab.
3. Set the outgoing event name to `join`.
4. Send a single text argument, `PricesRoom`. Do not enable Ack because the
   current server implements room authorization errors through events.
5. Confirm that UPDATE events arrive for AAPL, MSFT, NVDA and TSLA.

### Trader Service

1. Run the Authenticate User HTTP request in the collection (using a seeded account such as `trader1@mytrade.com`).
2. Use the returned token from the authentication response or the collection's
   `authToken` variable.
3. Connect to the trader Socket.IO URL (port 8081 by default).
4. Add listeners for `CREATE`, `UPDATE`, `CANCEL`, and `error`.
5. Set the outgoing event name to `join` and use two text arguments:
   - First argument: `TradesRoom`.
   - Second argument: the authenticated token.
6. Execute an authenticated trade creation, update or cancellation request
   while the socket is connected. The matching event should arrive.

Sending `join` with a missing or invalid token should produce the server's
`error` event. The Trader Service authorizes the room using User Service.
The client sends only the logical TradesRoom name.

The automated trade broadcast checks use a configurable
`socketJoinDelayMs` before creating the test trade, allowing remote token
validation to finish after the Socket.IO join packet is accepted.



---

## REST API Endpoints

### User Service (`:8082`, `/v1`)

| Method | Endpoint | Auth Required | Description |
| --- | --- | --- | --- |
| `POST` | `/v1/users/authenticate` | No | Authenticate credentials and receive a Bearer token |
| `POST` | `/v1/users/validate` | No (body: `{ token }`) | Validate a token (optional `?refreshExpiry=true\|false`); used by `trader-service` |
| `GET` | `/v1/users` | Yes | Fetch the authenticated user's profile |

### Trader Service (`:8081`, `/v1`)

| Method | Endpoint | Auth Required | Description |
| --- | --- | --- | --- |
| `GET` | `/v1/trades/all` | Yes | Fetch paginated trades across all traders (`status`, `side`, `pageNumber`, `pageSize`) |
| `GET` | `/v1/trades/trader` | Yes | Fetch paginated trades for the authenticated trader only |
| `GET` | `/v1/trades/:id` | Yes | Fetch a specific trade owned by the authenticated trader |
| `POST` | `/v1/trades` | Yes | Create a new trade and broadcast `CREATE` to `TradesRoom` |
| `PUT` | `/v1/trades/:id` | Yes | Amend an owned trade and broadcast `UPDATE` to `TradesRoom` |
| `PATCH` | `/v1/trades/:id/cancel` | Yes | Cancel an owned active trade and broadcast `CANCEL` to `TradesRoom` |
| `PATCH` | `/v1/trades/trader/cancel-many` | Yes | Bulk-cancel owned active trades and broadcast `CANCEL` events |

---

## Real-Time Socket.IO Events

| Service | Room | Auth | Client Emits | Server Broadcasts |
| --- | --- | --- | --- | --- |
| `trader-service` (`:8081`) | `TradesRoom` | Bearer token (validated via `user-service`) | `join("TradesRoom", token)`, `leave("TradesRoom")` | `CREATE`, `UPDATE`, `CANCEL` (`Trade` payload) |
| `price-update-service` (`:8080`) | `PricesRoom` | None | `join("PricesRoom")`, `leave("PricesRoom")` | `NEW`, `UPDATE` (`Price` payload) |

---

## Getting Started

### Prerequisites

- **Node.js** (v20+ recommended for `--env-file-if-exists`)
- **MongoDB** instance

### Environment Configuration

For MongoDB Configuration, I will provide the .env

1. **`backend/user-service/.env`**
   ```env
   MONGODB_URI=<to be provided>

   LOGMANAGER_LEVEL=debug
   LOGMANAGER_INCLUDECONSOLE=true
   ENABLECORSCHECK=false
   HTTPLISTENER_PORT=8082
   HTTPLISTENER_CORS_WHITELIST=*
   ENCRYPTION_KEY=<16-character-key>
   ENCRYPTION_IV=<16-character-iv>
   ```

2. **`backend/trader-service/.env`**
   ```env
      MONGODB_URI=<to be provided>

   LOGMANAGER_LEVEL=debug
   LOGMANAGER_INCLUDECONSOLE=true
   ENABLECORSCHECK=false
   HTTPLISTENER_PORT=8081
   HTTPLISTENER_CORS_WHITELIST=*
   ENCRYPTION_KEY=<16-character-key>
   ENCRYPTION_IV=<16-character-iv>
   USER_SERVICE_URL=http://localhost:8082
   ```

3. **`backend/price-update-service/.env`**
   ```env
      MONGODB_URI=<to be provided>

   LOGMANAGER_LEVEL=debug
   LOGMANAGER_INCLUDECONSOLE=true
   ENABLECORSCHECK=false
   HTTPLISTENER_PORT=8080
   HTTPLISTENER_CORS_WHITELIST=*
   PRICE_UPDATE_INTERVAL_MS=2000
   ```

4. **`frontend/.env`**
   ```env
   VITE_TRADER_API_URL=http://localhost:8081/v1
   VITE_USER_API_URL=http://localhost:8082/v1
   VITE_TRADER_SOCKET_URL=http://localhost:8081/v1
   VITE_PRICE_SOCKET_URL=http://localhost:8080/v1
   ```

> **Note:** `ENCRYPTION_KEY` and `ENCRYPTION_IV` must match between `user-service` and `trader-service` (both must be 16 UTF-8 bytes).
