import { describe, it, before } from "node:test";
import assert from "node:assert/strict";
import { TradeManager } from "../../../../database/trader-service/trade-manager";

describe("TradeManager", () => {
    const mockLog = { info: () => {}, error: () => {} } as any;

    before(() => {
        process.env.MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/MyTradesTest";
    });

    it("IsValidSortField accepts only whitelisted columns", () => {
        const allowed = [
            "symbol", "trader", "side", "quantity", "price",
            "notional", "total", "book", "counterParty", "status", "updatedAt",
        ];
        for (const field of allowed) {
            assert.equal(TradeManager.IsValidSortField(field), true, `Expected ${field} to be valid`);
        }

        assert.equal(TradeManager.IsValidSortField("password"), false);
        assert.equal(TradeManager.IsValidSortField("$where"), false);
        assert.equal(TradeManager.IsValidSortField(""), false);
    });

    it("getTrades rejects invalid pagination parameters with RangeError", async () => {
        const manager = new TradeManager(mockLog);
        await assert.rejects(() => manager.getTrades("", "", "", 0, 10), RangeError);
        await assert.rejects(() => manager.getTrades("", "", "", 1, -5), RangeError);
    });

    it("getTrades uses aggregation pipeline with $multiply when sorting by total or notional", async () => {
        const manager = new TradeManager(mockLog);
        let capturedPipeline: any[] | undefined;

        const mockCollection = {
            countDocuments: async () => 2,
            aggregate: (pipeline: any[]) => {
                capturedPipeline = pipeline;
                return { toArray: async () => [] };
            },
            find: () => {
                throw new Error("find() should not be called for computed total sort");
            },
        };

        (manager as any)._mongoDbManager = {
            connect: async () => {},
            getDb: () => ({ collection: () => mockCollection }),
        };

        const page = await manager.getTrades("", "ACTIVE", "BUY", 1, 10, "total", "desc");

        assert.equal(page.totalItems, 2);
        assert.ok(Array.isArray(capturedPipeline));
        assert.deepEqual(capturedPipeline![0], { $match: { status: "ACTIVE", side: "BUY" } });
        assert.deepEqual(capturedPipeline![1], {
            $addFields: { __computedNotional: { $multiply: ["$quantity", "$price"] } },
        });
        assert.deepEqual(capturedPipeline![2], {
            $sort: { __computedNotional: -1, _id: -1 },
        });
    });

    it("getTrades uses collection.find().sort() for standard columns", async () => {
        const manager = new TradeManager(mockLog);
        let capturedSort: any;

        const mockCollection = {
            countDocuments: async () => 1,
            find: () => ({
                sort: (s: any) => {
                    capturedSort = s;
                    return {
                        skip: () => ({
                            limit: () => ({
                                toArray: async () => [],
                            }),
                        }),
                    };
                },
            }),
        };

        (manager as any)._mongoDbManager = {
            connect: async () => {},
            getDb: () => ({ collection: () => mockCollection }),
        };

        await manager.getTrades("", "", "", 1, 10, "symbol", "asc");
        assert.deepEqual(capturedSort, { symbol: 1, _id: 1 });
    });

    it("updateTrade and cancelTrade return undefined for invalid ObjectId without hitting DB", async () => {
        const manager = new TradeManager(mockLog);
        assert.equal(await manager.updateTrade("trader1@mytrade.com", "not-an-object-id", {} as any), undefined);
        assert.equal(await manager.cancelTrade("trader1@mytrade.com", "not-an-object-id"), undefined);
    });
});
