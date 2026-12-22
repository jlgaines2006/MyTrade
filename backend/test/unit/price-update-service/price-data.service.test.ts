import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { PriceDataService } from "../../../price-update-service/services/price.data.service";
import { RoomConstants } from "../../../backend-common/room.constants";

describe("PriceDataService", () => {
    it("publishes initial NEW prices for all 4 symbols on startPriceUpdates and logs each publish", async (t) => {
        const published: Array<{ room: string; event: string; payload: any }> = [];
        const logs: string[] = [];

        const mockSocket = {
            publish: (room: string, event: string, payload: any) => {
                published.push({ room, event, payload });
            },
        } as any;
        const mockLog = {
            info: (msg: string) => { logs.push(msg); },
            error: () => {},
        } as any;

        const originalSetInterval = globalThis.setInterval;
        let capturedTimerFn: (() => void) | undefined;
        globalThis.setInterval = ((fn: () => void) => {
            capturedTimerFn = fn;
            return { unref: () => {} } as any;
        }) as any;

        try {
            const service = new PriceDataService(mockLog, mockSocket);
            await service.startPriceUpdates();

            assert.equal(published.length, 4);
            assert.deepEqual(
                published.map((p) => p.payload.symbol),
                ["AAPL", "MSFT", "NVDA", "TSLA"]
            );
            for (const item of published) {
                assert.equal(item.room, RoomConstants.PRICES);
                assert.equal(item.event, "NEW");
                assert.ok(item.payload.price > 0);
            }
            assert.equal(logs.length, 4);

            // Trigger one interval tick and verify UPDATE events
            assert.ok(capturedTimerFn, "Expected setInterval callback to be registered");
            capturedTimerFn!();

            assert.equal(published.length, 8);
            const updates = published.slice(4);
            for (const item of updates) {
                assert.equal(item.room, RoomConstants.PRICES);
                assert.equal(item.event, "UPDATE");
                assert.ok(item.payload.price > 0);
                assert.ok(item.payload.previousPrice > 0);
            }
        } finally {
            globalThis.setInterval = originalSetInterval;
        }
    });

    it("onRoomJoined ignores unrelated rooms", () => {
        let publishCount = 0;
        const mockSocket = { publish: () => { publishCount++; } } as any;
        const mockLog = { info: () => {}, error: () => {} } as any;

        const service = new PriceDataService(mockLog, mockSocket);
        service.onRoomJoined({}, "unrelated-room");

        assert.equal(publishCount, 0);
    });
});
