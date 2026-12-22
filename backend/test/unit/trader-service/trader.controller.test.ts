import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { TraderController } from "../../../trader-service/controllers/trader.controller";
import { TradePage } from "../../../backend-models/trade-page.model";

function createMockRes() {
    const res: any = {
        statusCode: 200,
        body: undefined,
        status(code: number) {
            this.statusCode = code;
            return this;
        },
        json(payload: any) {
            this.body = payload;
            return this;
        },
    };
    return res;
}

describe("TraderController", () => {
    const mockLog = { info: () => {}, error: () => {} } as any;

    function createController(overrides: Record<string, any> = {}) {
        const mockDataService = {
            validateToken: async (token: string) =>
                token === "valid-tok"
                    ? { valid: true, userId: "trader1@mytrade.com", expiresAt: Date.now() + 60_000 }
                    : { valid: false, userId: null, expiresAt: null },
            getTradesByUser: async () => new TradePage(1, 20),
            addTrade: async (_u: string, trade: any) => ({ ...trade, _id: "new-id" }),
            updateTrade: async () => true,
            cancelTrade: async () => true,
            cancelMany: async (_u: string, ids: string[]) => ids.length,
            ...overrides,
        } as any;

        return new TraderController(mockLog, {} as any, {} as any, mockDataService);
    }

    it("getAllTrades returns 401 when Authorization header is missing or invalid", async () => {
        const controller = createController();

        const noAuthRes = createMockRes();
        await controller.getAllTrades({ headers: {}, query: {} } as any, noAuthRes);
        assert.equal(noAuthRes.statusCode, 401);

        const badTokRes = createMockRes();
        await controller.getAllTrades({ headers: { authorization: "Bearer bad" }, query: {} } as any, badTokRes);
        assert.equal(badTokRes.statusCode, 401);
    });

    it("getAllTrades returns 400 on invalid pagination or invalid sortBy/sortDir", async () => {
        const controller = createController();
        const authHeaders = { authorization: "Bearer valid-tok" };

        const badPageRes = createMockRes();
        await controller.getAllTrades({ headers: authHeaders, query: { pageNumber: "0", pageSize: "10" } } as any, badPageRes);
        assert.equal(badPageRes.statusCode, 400);
        assert.equal(badPageRes.body.message, "Invalid pageNumber or pageSize");

        const badSortFieldRes = createMockRes();
        await controller.getAllTrades({ headers: authHeaders, query: { sortBy: "invalidCol", sortDir: "asc" } } as any, badSortFieldRes);
        assert.equal(badSortFieldRes.statusCode, 400);
        assert.equal(badSortFieldRes.body.message, "Invalid sortBy or sortDir");

        const badSortDirRes = createMockRes();
        await controller.getAllTrades({ headers: authHeaders, query: { sortBy: "symbol", sortDir: "up" } } as any, badSortDirRes);
        assert.equal(badSortDirRes.statusCode, 400);
        assert.equal(badSortDirRes.body.message, "Invalid sortBy or sortDir");
    });

    it("getAllTrades forwards trader, status, side, pagination, and sort parameters", async () => {
        let capturedArgs: any[] = [];
        const controller = createController({
            getTradesByUser: async (...args: any[]) => {
                capturedArgs = args;
                return new TradePage(2, 10);
            },
        });

        const res = createMockRes();
        await controller.getAllTrades(
            {
                headers: { authorization: "Bearer valid-tok" },
                query: {
                    trader: "trader2@mytrade.com",
                    status: "ACTIVE",
                    side: "BUY",
                    pageNumber: "2",
                    pageSize: "10",
                    sortBy: "total",
                    sortDir: "desc",
                },
            } as any,
            res
        );

        assert.equal(res.statusCode, 200);
        assert.deepEqual(capturedArgs, ["trader2@mytrade.com", "ACTIVE", "BUY", 2, 10, "total", "desc"]);
    });

    it("getTradesByUser forces the authenticated userId from the Bearer token", async () => {
        let capturedUser: string | undefined;
        const controller = createController({
            getTradesByUser: async (user: string) => {
                capturedUser = user;
                return new TradePage(1, 20);
            },
        });

        const res = createMockRes();
        await controller.getTradesByUser(
            {
                headers: { authorization: "Bearer valid-tok" },
                query: { sortBy: "price", sortDir: "asc" },
            } as any,
            res
        );

        assert.equal(res.statusCode, 200);
        assert.equal(capturedUser, "trader1@mytrade.com");
    });

    it("cancelMany returns 400 for empty ids array and 200 with cancelledCount on valid ids", async () => {
        const controller = createController();
        const authHeaders = { authorization: "Bearer valid-tok" };

        const emptyRes = createMockRes();
        await controller.cancelMany({ headers: authHeaders, body: { ids: [] } } as any, emptyRes);
        assert.equal(emptyRes.statusCode, 400);

        const okRes = createMockRes();
        await controller.cancelMany({ headers: authHeaders, body: { ids: ["a", "b"] } } as any, okRes);
        assert.equal(okRes.statusCode, 200);
        assert.deepEqual(okRes.body, { cancelledCount: 2 });
    });
});
