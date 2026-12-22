INitial

## Build and start Trader Service

After installing the Trader Service, backend-shared, backend-models and
database package dependencies, run the following from
`backend/trader-service` in WSL or Linux:

~~~bash
npm run build
npm start
~~~

The build uses native shell commands to clean `dist` and copy the installed package
dependencies into their corresponding output directories. The start script
loads the local `.env` file when present and starts the compiled Trader Service.
The private environment file is not copied into the output directory.

The build invokes the TypeScript entry point directly so it selects the
compiler for the current operating system. A shared Windows and WSL
installation must contain both matching native TypeScript packages under
`node_modules/@typescript`. Reinstalling dependencies may remove the binary
for the other platform. The dependency copy excludes the platform-specific
top-level npm launchers in `node_modules/.bin`, since the compiled server
starts directly with Node.js.

Configure the MongoDB connection, crypto key, IV and HTTP port for the intended
development database before starting. The entry point runs the development
seeder during startup.

## User Service token validation

User Service owns authentication tokens and their rolling 30-minute expiry.
Trader Service requires the following setting in its local `.env`:

~~~dotenv
USER_SERVICE_URL=http://localhost:8082
~~~

Trader Service validates tokens through `POST /v1/users/validate` on User
Service with a JSON body containing `token`. The response includes `valid`,
`userId` and `expiresAt` (milliseconds since the Unix epoch). An unknown,
revoked or already removed token has no available expiry and returns
`expiresAt: null`.

Trade HTTP requests and authenticated Socket.IO joins renew the inactivity
timeout. Socket.IO trade publications validate the subscriber's token with
`refreshExpiry=false` to avoid renewing it from server-generated activity.
An unavailable User Service causes HTTP authorization to return 503 and
Socket.IO authorization to deny access.

## Build and start Price Update Service

From `backend/price-update-service`, after installing the Price Update Service,
backend-shared and backend-models dependencies, run:

~~~bash
npm run build
npm start
~~~

This uses the same direct TypeScript entry point and native shell copy commands
as Trader Service. The copy includes the compiled service and its shared and
model dependencies, excluding npm launchers. The public price server loads its
local `.env` file when present, without copying it to `dist`.

## Windows-native build and start

Both services also provide `clean-win`, `copy-win`, `build-win` and
`start-win` for Windows PowerShell or the Windows command prompt:

~~~powershell
npm run build-win
npm run start-win
~~~

The Windows build uses the Windows command shell and Robocopy to copy dependencies, excluding
platform-specific npm launchers. It uses the installed Windows TypeScript
compiler and the same compiled entry points as the WSL/Linux scripts.

## Postman integration tests

The collection and local environment are available under
`backend/test/postman`. The accompanying README describes the automated
HTTP and Socket.IO tests, the required development services, and the native
Socket.IO client setup.
