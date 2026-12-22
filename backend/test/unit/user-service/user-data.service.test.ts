import { describe, it, afterEach } from "node:test";
import assert from "node:assert/strict";
import { UserDataService } from "../../../user-service/services/user-data.service";
import { TokenDataService } from "../../../user-service/services/token-data.service";

describe("UserDataService", () => {
    const tokensToCleanup: string[] = [];

    afterEach(() => {
        const tokenSvc = TokenDataService.getInstance({} as any, {} as any, {} as any);
        for (const t of tokensToCleanup.splice(0)) {
            tokenSvc.removeToken(t);
        }
    });

    it("GetUser returns the public user profile from UserManager", async () => {
        const expectedProfile = {
            _id: "trader1@mytrade.com",
            emailAddress: "trader1@mytrade.com",
            firstName: "Trader",
            lastName: "1",
        };
        const mockUserManager = {
            GetUser: async (email: string) => (email === "trader1@mytrade.com" ? expectedProfile : undefined),
        } as any;
        const mockLog = { info: () => {}, error: () => {} } as any;

        const service = new UserDataService(mockLog, {} as any, {} as any, mockUserManager);
        const profile = await service.GetUser("trader1@mytrade.com");

        assert.deepEqual(profile, expectedProfile);
    });

    it("GetUser logs an error and returns undefined when UserManager rejects", async () => {
        let errorLogged = false;
        const mockLog = {
            info: () => {},
            error: () => { errorLogged = true; },
        } as any;
        const mockUserManager = {
            GetUser: async () => { throw new Error("DB error"); },
        } as any;

        const service = new UserDataService(mockLog, {} as any, {} as any, mockUserManager);
        const profile = await service.GetUser("trader1@mytrade.com");

        assert.equal(profile, undefined);
        assert.equal(errorLogged, true);
    });

    it("AuthenticateUser stores normalized userId in TokenDataService on success", async () => {
        const mockToken = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";
        tokensToCleanup.push(mockToken);

        const mockUserManager = {
            AuthenticateUser: async () => mockToken,
            NormalizeEmailAddress: (email: string) => email.trim().toLowerCase(),
        } as any;
        const mockLog = { info: () => {}, error: () => {} } as any;

        const service = new UserDataService(mockLog, {} as any, {} as any, mockUserManager);
        const token = await service.AuthenticateUser("  TRADER1@MyTrade.com ", "MyTradeDemo!2026");

        assert.equal(token, mockToken);
        assert.equal(service.GetUserIdByToken(mockToken), "trader1@mytrade.com");

        const validation = service.ValidateToken(mockToken, false);
        assert.equal(validation.valid, true);
        assert.equal(validation.userId, "trader1@mytrade.com");
    });

    it("AuthenticateUser returns undefined on invalid credentials without storing a token", async () => {
        const mockUserManager = {
            AuthenticateUser: async () => undefined,
            NormalizeEmailAddress: (email: string) => email.trim().toLowerCase(),
        } as any;
        const mockLog = { info: () => {}, error: () => {} } as any;

        const service = new UserDataService(mockLog, {} as any, {} as any, mockUserManager);
        const token = await service.AuthenticateUser("trader1@mytrade.com", "wrong");

        assert.equal(token, undefined);
    });
});
