import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { TokenDataService } from "../../../user-service/services/token-data.service";

function createMockDeps() {
    return {
        logManager: { info: () => {}, error: () => {}, debug: () => {} } as any,
        socketManager: { publish: () => {} } as any,
        tradeManager: {} as any,
    };
}

describe("TokenDataService", () => {
    let service: TokenDataService;
    const createdTokens: string[] = [];

    beforeEach(() => {
        const deps = createMockDeps();
        service = TokenDataService.getInstance(
            deps.logManager,
            deps.socketManager,
            deps.tradeManager
        );
    });

    afterEach(() => {
        for (const token of createdTokens.splice(0)) {
            service.removeToken(token);
        }
    });

    it("stores a token and resolves the associated userId", () => {
        const token = "unit-token-store-1";
        createdTokens.push(token);

        service.storeToken(token, "trader1@mytrade.com");

        const userId = service.getUserIdByToken(token);
        assert.equal(userId, "trader1@mytrade.com");
    });

    it("returns undefined and invalid result for an unknown token", () => {
        assert.equal(service.getUserIdByToken("does-not-exist"), undefined);

        const validation = service.validateToken("does-not-exist");
        assert.equal(validation.valid, false);
        assert.equal(validation.userId, null);
        assert.equal(validation.expiresAt, null);
    });

    it("preserves expiresAt when refreshExpiry is false and renews when true", async () => {
        const token = "unit-token-refresh-1";
        createdTokens.push(token);

        service.storeToken(token, "trader2@mytrade.com");
        const initial = service.validateToken(token, false);
        assert.equal(initial.valid, true);
        assert.equal(initial.userId, "trader2@mytrade.com");
        assert.equal(typeof initial.expiresAt, "number");

        await new Promise((r) => setTimeout(r, 25));

        const withoutRefresh = service.validateToken(token, false);
        assert.equal(withoutRefresh.valid, true);
        assert.equal(withoutRefresh.expiresAt, initial.expiresAt);

        const withRefresh = service.validateToken(token, true);
        assert.equal(withRefresh.valid, true);
        assert.ok((withRefresh.expiresAt as number) > (initial.expiresAt as number));
    });

    it("removes a single token via removeToken", () => {
        const token = "unit-token-remove-1";
        createdTokens.push(token);

        service.storeToken(token, "trader3@mytrade.com");
        service.removeToken(token);

        assert.equal(service.getUserIdByToken(token), undefined);
    });

    it("revokes all tokens for a specific user via removeUserTokens", () => {
        const t1 = "unit-token-user-a-1";
        const t2 = "unit-token-user-a-2";
        const t3 = "unit-token-user-b-1";
        createdTokens.push(t1, t2, t3);

        service.storeToken(t1, "trader4@mytrade.com");
        service.storeToken(t2, "trader4@mytrade.com");
        service.storeToken(t3, "trader5@mytrade.com");

        service.removeUserTokens("trader4@mytrade.com");

        assert.equal(service.getUserIdByToken(t1), undefined);
        assert.equal(service.getUserIdByToken(t2), undefined);
        assert.equal(service.getUserIdByToken(t3), "trader5@mytrade.com");
    });
});
