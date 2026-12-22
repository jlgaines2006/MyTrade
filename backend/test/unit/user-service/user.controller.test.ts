import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { UserController } from "../../../user-service/controllers/user.controller";
import { TokenValidationResult } from "../../../backend-models/token-validation.model";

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

describe("UserController", () => {
    const mockLog = { info: () => {}, error: () => {} } as any;

    it("AuthenticateUser returns 400 when credentials are missing", async () => {
        const controller = new UserController(mockLog, {} as any, {} as any, {} as any, {} as any);
        const res = createMockRes();

        await controller.AuthenticateUser({ body: { emailAddress: "trader1@mytrade.com" } } as any, res);

        assert.equal(res.statusCode, 400);
        assert.equal(res.body.message, "Credentials are required");
    });

    it("AuthenticateUser returns 401 on invalid credentials and 200 with token on success", async () => {
        const mockService = {
            AuthenticateUser: async (_email: string, pw: string) => (pw === "good" ? "tok-123" : undefined),
        } as any;
        const controller = new UserController(mockLog, {} as any, {} as any, {} as any, mockService);

        const failRes = createMockRes();
        await controller.AuthenticateUser({ body: { emailAddress: "a@b.com", password: "bad" } } as any, failRes);
        assert.equal(failRes.statusCode, 401);

        const okRes = createMockRes();
        await controller.AuthenticateUser({ body: { emailAddress: "a@b.com", password: "good" } } as any, okRes);
        assert.equal(okRes.statusCode, 200);
        assert.deepEqual(okRes.body, { token: "tok-123" });
    });

    it("Validate returns 400 for missing token or invalid refreshExpiry", () => {
        const controller = new UserController(mockLog, {} as any, {} as any, {} as any, {} as any);

        const missingRes = createMockRes();
        controller.Validate({ body: {}, query: {} } as any, missingRes);
        assert.equal(missingRes.statusCode, 400);
        assert.equal(missingRes.body.valid, false);

        const badQueryRes = createMockRes();
        controller.Validate({ body: { token: "abc" }, query: { refreshExpiry: "maybe" } } as any, badQueryRes);
        assert.equal(badQueryRes.statusCode, 400);
        assert.equal(badQueryRes.body.valid, false);
    });

    it("Validate forwards refreshExpiry=false to UserDataService.ValidateToken", () => {
        let receivedRefresh: boolean | undefined;
        const expected = new TokenValidationResult();
        expected.valid = true;
        expected.userId = "trader1@mytrade.com";
        expected.expiresAt = Date.now() + 60_000;

        const mockService = {
            ValidateToken: (_token: string, refresh: boolean) => {
                receivedRefresh = refresh;
                return expected;
            },
        } as any;

        const controller = new UserController(mockLog, {} as any, {} as any, {} as any, mockService);
        const res = createMockRes();
        controller.Validate({ body: { token: "abc" }, query: { refreshExpiry: "false" } } as any, res);

        assert.equal(res.statusCode, 200);
        assert.equal(receivedRefresh, false);
        assert.deepEqual(res.body, expected);
    });

    it("GetUser returns 401 without Bearer token and 200 with valid profile", async () => {
        const mockService = {
            GetUserIdByToken: (t: string) => (t === "valid-tok" ? "trader1@mytrade.com" : undefined),
            GetUser: async (email: string) => ({ _id: email, emailAddress: email, firstName: "Trader", lastName: "1" }),
        } as any;
        const controller = new UserController(mockLog, {} as any, {} as any, {} as any, mockService);

        const unauthRes = createMockRes();
        await controller.GetUser({ headers: {} } as any, unauthRes);
        assert.equal(unauthRes.statusCode, 401);

        const okRes = createMockRes();
        await controller.GetUser({ headers: { authorization: "Bearer valid-tok" } } as any, okRes);
        assert.equal(okRes.statusCode, 200);
        assert.equal(okRes.body.emailAddress, "trader1@mytrade.com");
    });
});
