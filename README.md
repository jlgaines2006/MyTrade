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

## Trade pagination

Trade lists accept the optional `pageNumber` and `pageSize` parameters. The
defaults are page 1 and 50 trades per page.

- `GET /trades/all?pageNumber=2&pageSize=20`
- `GET /trades/trader/user@example.invalid?status=ACTIVE&side=BUY&pageNumber=1&pageSize=20`

The response contains `trades`, `pageNumber`, `pageSize`, `totalItems`, and
`totalPages`. Results are sorted by descending MongoDB document ID, and totals
apply to all trades matching the same filters. A page beyond the last page
returns an empty trade list with the matching totals. A search with no matching
trades returns zero total items and pages.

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
