INitial

## User management

The database `UserManager` manages accounts in the `MyTrades.users` collection.
It uses the trimmed, lowercase email address as the MongoDB `_id` and login
identifier, while retaining the separate `emailAddress` field.

- `CreateUser(emailAddress, password, firstName, lastName)` stores an encrypted password using the supplied CryptoManager.
- `GetUser(emailAddress)` retrieves the public profile without the password.
- `DeleteUser(emailAddress)` deletes the matching account.
- `AuthenticateUser(emailAddress, password)` returns a new GUID on successful authentication or `undefined` on failure.

The trader service exposes the same four operations through `UserDataService`.
It receives a `UserManager` in its constructor and delegates account operations
to the database manager using the existing trader service promise pattern.

After successful authentication, `UserDataService` registers the returned GUID
and associated user ID with the singleton `TokenDataService`. Tokens are stored
in memory with a rolling 30-minute inactivity timeout. Each successful
`GetUserIdByToken(token)` lookup renews the timeout. Unknown tokens and tokens
that have expired return `undefined`. Deleting a user through the service removes
that user's tokens, and restarting the process clears all tokens.

The `UserController` registers the following endpoints:

- `POST /users` creates an account using the email address, password, first name and last name.
- `POST /users/authenticate` validates the email address and password and returns the token.
- `GET /users` returns the authenticated account's public profile.
- `DELETE /users` deletes the authenticated account and revokes its tokens.

The GET and DELETE endpoints require an `Authorization: Bearer <token>` header.
The account email address is resolved exclusively from the token for these
two endpoints. Missing, invalid or expired tokens return HTTP 401.
Valid token activity renews its rolling expiration through `UserDataService`.

## Trade pagination

All trade GET endpoints accept the optional `pageNumber` and `pageSize` parameters. The
defaults are page 1 and 20 trades per page.

- `GET /trades/all?pageNumber=2&pageSize=20`
- `GET /trades/trader?status=ACTIVE&side=BUY&pageNumber=1&pageSize=20`
- `GET /trades/507f1f77bcf86cd799439011?pageNumber=1&pageSize=20`

The response contains `trades`, `pageNumber`, `pageSize`, `totalItems`, and
`totalPages`. Results are sorted by descending MongoDB document ID, and totals
apply to all trades matching the same filters. A page beyond the last page
returns an empty trade list with the matching totals. A search with no matching
trades returns zero total items and pages.

The trade ID lookup returns the same page structure, with at most one matching
trade. When the trade does not exist for the specified user, the endpoint
returns HTTP 404 with zero totals and an empty trade list.

Trade routes that require a trade ID reject missing, blank, or
non-string route parameters with HTTP 400.

## Trade authorization

All trade routes require an `Authorization: Bearer <token>` header.
`TraderController` validates the token through the singleton
`TokenDataService`, which renews valid tokens' 30-minute inactivity timeout.
Missing, invalid or expired tokens return HTTP 401.

The token alone identifies the user for every trade query and modification.
Trade endpoints do not accept a user ID in their URL, and another account's
trade IDs cannot be used to retrieve or modify its trades.
`GET /trades/all` returns all trades belonging to the authenticated user,
using the requested pagination.

The trade endpoints are:

- `GET /trades/all` and `GET /trades/trader`
- `GET /trades/:id`
- `POST /trades`
- `PUT /trades/:id`
- `PATCH /trades/:id/cancel`
- `PATCH /trades/trader/cancel-many`
- `DELETE /trades/:id`
- `POST /trades/trader/delete-many`

## Trade socket authorization

Trader Service clients must include an authentication token to join the trade
room. Use the public room name with the token returned at login:

~~~javascript
socket.emit("join", "TradesRoom", token);
~~~

The Trader Service validates the token and resolves the user's private room.
The client cannot choose another user's room. An invalid, missing or expired
token produces a `roomJoinError` event and the client does not join.
Each trade publication checks that subscribers' tokens are still valid.
Incoming trade updates do not renew the timeout, while a successful room join
does. To unsubscribe, emit `leave` with `TradesRoom`.

CREATE, UPDATE and CANCEL events are published using the trades returned by
successful database operations. Bulk cancellation publishes one event for each
distinct active trade that was successfully cancelled. A publication failure
is logged while the trade operation retains its database result.

The separate Price Update Service continues to provide its public price feed.

## Start Trader Service

The `backend/trader-service/trader.server.ts` entry point initializes logging,
HTTP, Socket.IO, encryption and the database managers. It connects to MongoDB
before starting the HTTP listener and registering both the user and trade
controller routers.

Configure the development environment with `HTTPLISTENER_PORT`, `MONGODB_URI`,
`CRYPTO_KEY`, and `CRYPTO_IV`. The crypto key and IV must each be 16 UTF-8 bytes
and must remain consistent across restarts. Keep their values private.
`LOGMANAGER_LEVEL` and `LOGMANAGER_INCLUDECONSOLE` control logging.

After installing the database, backend-models, backend-shared and trader-service
dependencies, run the following from the repository root. The compiled server
uses the installed shared and database dependencies through `NODE_PATH`.

~~~powershell
.\backend\trader-service\node_modules\.bin\tsc.cmd --project backend/trader-service/tsconfig.json
$env:NODE_PATH = @(
    (Resolve-Path .\backend\backend-shared\node_modules).Path
    (Resolve-Path .\database\node_modules).Path
    (Resolve-Path .\backend\backend-models\node_modules).Path
) -join [System.IO.Path]::PathSeparator
node .\backend\trader-service\dist\backend\trader-service\trader.server.js
~~~

## Type-check the database

The database project loads Node.js types for `process.env` and MongoDB client options. Run this command from the repository root after installing the database and backend-shared dependencies.

~~~powershell
npx --prefix database tsc --project database/tsconfig.json --noEmit
~~~

## Type-check the backend listeners

From the repository root, run this command after installing the package dependencies for backend-listeners and backend-shared.

~~~powershell
npx --prefix backend/backend-listeners tsc --project backend/backend-listeners/tsconfig.json --noEmit
~~~

## Type-check the shared backend package

From the repository root, run this command after installing the backend-shared dependencies.

~~~powershell
.\backend\backend-shared\node_modules\.bin\tsc.cmd --project backend/backend-shared/tsconfig.json --noEmit
~~~
