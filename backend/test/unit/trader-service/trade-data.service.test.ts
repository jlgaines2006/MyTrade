import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { TradeDataService } from "../../../trader-service/services/trade.data.service";
import { TradePage } from "../../../backend-models/trade-page.model";
import { RoomConstants } from "../../../backend-common/room.constants";

describe("TradeDataService", () => {
    const mockLog = { info: () => {}, error: () => {} } as any;
    const mockCrypto = {} as any;

    before(() => {
        process.env.USER_SERVICE_URL = process.env.USER_SERVICE_URL || "http://localhost:8082";
    });

    it("addTrade publishes CREATE to TradesRoom only when TradeManager persists the trade", async () => {
        const published: Array<{ room: string; event: string; payload: any }> = [];
        const mockSocket = {
            publish: (room: string, event: string, payload: any) => {
                published.push({ room, event, payload });
            },
        } as any;
        const persisted = {
            _id: "6b2a60dfdb780ba6f557e7b9",
            symbol: "AAPL",
            side: "BUY",
            quantity: 100,
            price: 250,
            status: "ACTIVE",
        };
        const mockTradeManager = {
            addTrade: async () => persisted,
        } as any;

        const service = new TradeDataService(mockLog, mockSocket, mockTradeManager, mockCrypto);
        const created = await service.addTrade("  TRADER1@MyTrade.com ", persisted as any);

        assert.deepEqual(created, persisted);
        assert.equal(published.length, 1);
        assert.equal(published[0].room, RoomConstants.TRADES);
        assert.equal(published[0].event, "CREATE");
        assert.equal(published[0].payload.trader, "trader1@mytrade.com");
    });

    it("addTrade does NOT publish when TradeManager returns undefined", async () => {
        let publishCount = 0;
        const mockSocket = { publish: () => { publishCount++; } } as any;
        const mockTradeManager = { addTrade: async () => undefined } as any;

        const service = new TradeDataService(mockLog, mockSocket, mockTradeManager, mockCrypto);
        const created = await service.addTrade("trader1@mytrade.com", {} as any);

        assert.equal(created, undefined);
        assert.equal(publishCount, 0);
    });

    it("updateTrade publishes UPDATE and returns true on success, false on failure", async () => {
        const published: string[] = [];
        const mockSocket = { publish: (_r: string, event: string) => { published.push(event); } } as any;
        const mockTradeManager = {
            updateTrade: async (_u: string, id: string) =>
                id === "ok" ? { _id: id, symbol: "MSFT", side: "SELL", quantity: 50, price: 400, status: "ACTIVE" } : undefined,
        } as any;

        const service = new TradeDataService(mockLog, mockSocket, mockTradeManager, mockCrypto);

        assert.equal(await service.updateTrade("trader1@mytrade.com", "ok", {} as any), true);
        assert.equal(await service.updateTrade("trader1@mytrade.com", "missing", {} as any), false);
        assert.deepEqual(published, ["UPDATE"]);
    });

    it("cancelMany publishes one CANCEL event per cancelled trade", async () => {
        const events: Array<{ event: string; id: string }> = [];
        const mockSocket = {
            publish: (_r: string, event: string, payload: any) => {
                events.push({ event, id: String(payload._id) });
            },
        } as any;
        const mockTradeManager = {
            cancelMany: async () => [
                { _id: "t1", symbol: "AAPL", side: "BUY", quantity: 10, price: 100, status: "CANCELLED" },
                { _id: "t2", symbol: "TSLA", side: "SELL", quantity: 20, price: 300, status: "CANCELLED" },
            ],
        } as any;

        const service = new TradeDataService(mockLog, mockSocket, mockTradeManager, mockCrypto);
        const count = await service.cancelMany("trader1@mytrade.com", ["t1", "t2"]);

        assert.equal(count, 2);
        assert.deepEqual(events, [
            { event: "CANCEL", id: "t1" },
            { event: "CANCEL", id: "t2" },
        ]);
    });

    it("getTradesByUser forwards sortBy and sortDir to TradeManager.getTrades", async () => {
        let receivedArgs: any[] = [];
        const expectedPage = new TradePage(1, 20);
        const mockTradeManager = {
            getTrades: async (...args: any[]) => {
                receivedArgs = args;
                return expectedPage;
            },
        } as any;

        const service = new TradeDataService(mockLog, {} as any, mockTradeManager, mockCrypto);
        const page = await service.getTradesByUser("", "ACTIVE", "BUY", 1, 20, "total", "desc");

        assert.equal(page, expectedPage);
        assert.deepEqual(receivedArgs, ["", "ACTIVE", "BUY", 1, 20, "total", "desc"]);
    });

    it("validateToken returns valid result from user-service and handles HTTP failures safely", async () => {
        const originalFetch = globalThis.fetch;
        const service = new TradeDataService(mockLog, {} as any, {} as any, mockCrypto);

        try {
            globalThis.fetch = (async () => ({
                ok: true,
                json: async () => ({ valid: true, userId: "trader1@mytrade.com", expiresAt: Date.now() + 60_000 }),
            })) as any;

            const ok = await service.validateToken("tok-1", false);
            assert.equal(ok.valid, true);
            assert.equal(ok.userId, "trader1@mytrade.com");

            globalThis.fetch = (async () => ({ ok: false, status: 500 })) as any;
            await assert.rejects(
                () => service.validateToken("tok-1", false),
                /User Service unavailable/
            );
        } finally {
            globalThis.fetch = originalFetch;
        }
    });
});
