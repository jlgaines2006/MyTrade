import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { CryptoManager } from "../../../backend-shared/crypto.manager";

describe("CryptoManager", () => {
    const key = "1234567890123456";
    const iv = "6543210987654321";

    it("Encrypt and Decrypt round-trip returns the original plaintext", () => {
        const crypto = new CryptoManager(key, iv);
        const secret = "MyTradeDemo!2026";

        const cipher = crypto.Encrypt(secret);
        assert.notEqual(cipher, secret);
        assert.equal(crypto.Decrypt(cipher), secret);
    });

    it("EncryptWithKey and DecryptWithKey round-trip with custom key and IV", () => {
        const crypto = new CryptoManager(key, iv);
        const customKey = "abcdef1234567890";
        const customIv = "0987654321fedcba";
        const payload = "sensitive-value";

        const cipher = crypto.EncryptWithKey(payload, customKey, customIv);
        assert.equal(crypto.DecryptWithKey(cipher, customKey, customIv), payload);
    });
});
