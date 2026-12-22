# MyTrade Postman tests

Import `MyTrade.postman_collection.json` and
`MyTrade.local.postman_environment.json` into Postman, and select the
`MyTrade - Local` environment.

| Service | HTTP URL | Socket.IO URL |
| --- | --- | --- |
| Trader Service | http://localhost:8081 | ws://localhost:8081 |
| Price Update Service | http://localhost:8080 | ws://localhost:8080 |

Update the environment URLs if the service ports differ.

## Run the automated collection

Start both services against a disposable development database, then run the
entire collection in order. It creates a unique synthetic test account with a
generated password, authenticates it, tests the trade operations, checks
Socket.IO messages and price updates, cancels the created trades, and deletes
only the generated account. Token revocation is verified after account deletion.

The current HTTP API supports trade cancellation but does not expose a
trade deletion endpoint. Cancelled test trade records therefore remain in the
development database. The exported environment contains no passwords or
authentication tokens, and the generated credentials are held in collection
variables during the run.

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

Authenticate using the existing HTTP collection and copy the returned token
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

1. Run the Create User and Authenticate User HTTP requests in the collection.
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
`error` event. The server resolves the authenticated user's private room.
The client sends only the logical room name, never another user's room name.
