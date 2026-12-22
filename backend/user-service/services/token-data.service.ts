import {LogManager} from "../../backend-shared/log.manager";
import {SocketManager} from "../../backend-shared/socket.manager";
import {TradeManager} from "../../../database/trader-service/trade-manager";
import {BaseService} from "./base.service";
import {TokenValidationResult} from "../../backend-models/token-validation.model";

/// <summary>
/// Stores authenticated users' tokens and expires them after inactivity.
/// </summary>
export class TokenDataService extends BaseService {

    private static _instance: TokenDataService;
    private static readonly _tokenExpiryMs = 30 * 60 * 1000;

    private _tokens = new Map<string, {
        userId: string;
        expiresAt: number;
        timer: NodeJS.Timeout;
    }>();

    /// <summary>
    /// Initializes the singleton with the shared service dependencies.
    /// </summary>
    private constructor(
        logManager: LogManager,
        socketManager: SocketManager,
        tradeManager: TradeManager
    ) {
        super(logManager, socketManager, tradeManager);
    }

    /// <summary>
    /// Returns the shared token service instance for the current process.
    /// </summary>
    public static getInstance(
        logManager: LogManager,
        socketManager: SocketManager,
        tradeManager: TradeManager
    ): TokenDataService {
        if (!TokenDataService._instance) {
            TokenDataService._instance = new TokenDataService(
                logManager, socketManager, tradeManager
            );
        }

        return TokenDataService._instance;
    }

    /// <summary>
    /// Stores an authentication token and starts its inactivity timer.
    /// </summary>
    public storeToken(token: string, userId: string): void {
        this.removeToken(token);

        const timer = setTimeout(() => {
            this.removeToken(token);
        }, TokenDataService._tokenExpiryMs);

        timer.unref();

        this._tokens.set(token, {
            userId: userId,
            expiresAt: Date.now() + TokenDataService._tokenExpiryMs,
            timer: timer
        });
    }

    /// <summary>
    /// Returns the user ID for a valid token and optionally renews its inactivity timer.
    /// Returns undefined for an unknown or expired token.
    /// </summary>
    public getUserIdByToken(token: string, refreshExpiry: boolean = true): string | undefined {
        const validation = this.validateToken(token, refreshExpiry);
        const userId = validation.userId ?? undefined;

        return userId;
    }

    /// <summary>
    /// Validates a token and returns the user ID and expiry when available.
    /// Renews the inactivity timeout when the caller requests it.
    /// </summary>
    public validateToken(token: string, refreshExpiry: boolean = true): TokenValidationResult {
        const result = new TokenValidationResult();
        const tokenData = this._tokens.get(token);

        if (!tokenData) {
            return result;
        }

        result.expiresAt = tokenData.expiresAt;

        if (tokenData.expiresAt <= Date.now()) {
            this.removeToken(token);
            return result;
        }

        if (refreshExpiry) {
            tokenData.expiresAt = Date.now() + TokenDataService._tokenExpiryMs;
            tokenData.timer.refresh();
        }

        result.valid = true;
        result.userId = tokenData.userId;
        result.expiresAt = tokenData.expiresAt;

        return result;
    }

    /// <summary>
    /// Removes the specified token and cancels its inactivity timer.
    /// </summary>
    public removeToken(token: string): void {
        const tokenData = this._tokens.get(token);

        if (tokenData) {
            clearTimeout(tokenData.timer);
            this._tokens.delete(token);
        }
    }

    /// <summary>
    /// Revokes all tokens associated with the supplied user ID.
    /// </summary>
    public removeUserTokens(userId: string): void {
        for (const [token, tokenData] of this._tokens) {
            if (tokenData.userId === userId) {
                this.removeToken(token);
            }
        }
    }
}
