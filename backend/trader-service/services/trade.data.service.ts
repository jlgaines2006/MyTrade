import { BaseService } from "./base.service";
import { LogManager } from "../../backend-shared/log.manager";
import { SocketManager } from "../../backend-shared/socket.manager";
import { TradeManager } from "../../../database/trader-service/trade-manager";
import { Trade } from "../../backend-models/trade.model";
import { TradePage } from "../../backend-models/trade-page.model";
import { TokenValidationResult } from "../../backend-models/token-validation.model";
import {Price} from "../../backend-models/price.model";
import {RoomConstants} from "../../backend-common/room.constants";
import {SeederService} from "../../../database/seeder-service/seeder.service";
import {CryptoManager} from "../../backend-shared/crypto.manager";

export class TradeDataService extends BaseService {

    private _cryptoManager:CryptoManager;
    private _userServiceUrl: string;
    private static readonly _userServiceTimeoutMs = 5000;

    constructor(logManager: LogManager, socketManager: SocketManager, tradeManager: TradeManager,cryptoManager:CryptoManager) {
        super(logManager, socketManager, tradeManager);
        this._cryptoManager=cryptoManager;

        const userServiceUrl = process.env.USER_SERVICE_URL;

        if (!userServiceUrl || !userServiceUrl.trim()) {
            throw new Error("USER_SERVICE_URL is required.");
        }

        this._userServiceUrl = userServiceUrl.trim().replace(/\/+$/, "");
    }

    /// <summary>
    /// Requests token validation and expiry from User Service.
    /// Throws when User Service is unavailable or returns an invalid response.
    /// </summary>
    public validateToken(
        token: string,
        refreshExpiry: boolean = true
    ): Promise<TokenValidationResult> {
        return fetch(
            this._userServiceUrl + "/v1/users/validate?refreshExpiry=" + refreshExpiry,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ token: token }),
                signal: AbortSignal.timeout(TradeDataService._userServiceTimeoutMs)
            }
        )
            .then((response) => {
                if (!response.ok) {
                    throw new Error("Token validation failed.");
                }

                const result = response.json() as Promise<TokenValidationResult>;
                return result;
            })
            .then((result: TokenValidationResult) => {
                if (!result || typeof result.valid !== "boolean" ||
                    (result.expiresAt !== null &&
                        (typeof result.expiresAt !== "number" || !Number.isFinite(result.expiresAt))) ||
                    (result.valid &&
                        (typeof result.userId !== "string" || !result.userId.trim() ||
                            result.expiresAt === null))) {
                    throw new Error("Invalid token validation response.");
                }

                if (result.valid && result.expiresAt !== null && result.expiresAt <= Date.now()) {
                    const expired = new TokenValidationResult();
                    expired.expiresAt = result.expiresAt;
                    return expired;
                }

                return result;
            })
            .catch(() => {
                this._logManager.error("User Service validation unavailable", "TradeDataService.ValidateToken");
                throw new Error("User Service unavailable");
            });
    }

    /// <summary>
    /// Retrieves a page of all trades with their pagination totals.
    /// </summary>
    public getAllTrades(
        pageNumber: number = TradePage.DefaultPageNumber,
        pageSize: number = TradePage.DefaultPageSize
    ): Promise<TradePage> {
        return this._tradeManager.getTrades("", "", "", pageNumber, pageSize)
            .then((tradePage:TradePage) => {
                return tradePage;
            })
            .catch((err:any) => {
                this._logManager.error(err);
                const result = new TradePage(pageNumber, pageSize);
                return result;
            });
    }

    /// <summary>
    /// Retrieves a page of trades matching the user, status, side, and sort parameters.
    /// </summary>
    public getTradesByUser(
        user: string,
        status: string = "",
        side: string = "",
        pageNumber: number = TradePage.DefaultPageNumber,
        pageSize: number = TradePage.DefaultPageSize,
        sortBy: string = "updatedAt",
        sortDir: "asc" | "desc" = "desc"
    ): Promise<TradePage> {
        return this._tradeManager.getTrades(user, status, side, pageNumber, pageSize, sortBy, sortDir)
            .then((tradePage:TradePage) => {
                return tradePage;
            })
            .catch((err:any) => {
                this._logManager.error(err);
                const result = new TradePage(pageNumber, pageSize);
                return result;
            });
    }

    /// <summary>
    /// Retrieves a paginated trade lookup restricted to the supplied user and ID.
    /// </summary>
    public getTradeById(
        user: string,
        id: string,
        pageNumber: number = TradePage.DefaultPageNumber,
        pageSize: number = TradePage.DefaultPageSize
    ): Promise<TradePage> {
        return this._tradeManager.getTradeById(user, id, pageNumber, pageSize)
            .then((tradePage:TradePage) => {
                return tradePage;
            })
            .catch((err:any) => {
                this._logManager.error(err);
                const result = new TradePage(pageNumber, pageSize);
                return result;
            });
    }

    public addTrade(user: string, trade: Trade): Promise<Trade | undefined> {
        return this._tradeManager.addTrade(user, trade)
            .then(async (createdTrade: Trade | undefined) => {
                if (createdTrade) {
                    await this.publishTrade(createdTrade, "CREATE", user);
                }
                return createdTrade;
            })
            .catch((err:any) => {
                this._logManager.error(err);
                return undefined;
            });
    }

    public updateTrade(user: string, id: string, trade: Trade): Promise<boolean> {
        return this._tradeManager.updateTrade(user, id, trade)
            .then(async (updatedTrade: Trade | undefined) => {
                if (updatedTrade) {
                    await this.publishTrade(updatedTrade, "UPDATE", user);
                    return true;
                }

                return false;
            })
            .catch((err:any) => {
                this._logManager.error(err);
                return false;
            });
    }

    public cancelTrade(user: string, id: string): Promise<boolean> {
        return this._tradeManager.cancelTrade(user, id)
            .then(async (cancelledTrade: Trade | undefined) => {
                if (cancelledTrade) {
                    await this.publishTrade(cancelledTrade, "CANCEL", user);
                    return true;
                }

                return false;
            })
            .catch((err:any) => {
                this._logManager.error(err);
                return false;
            });
    }

    public cancelMany(user: string, ids: string[]): Promise<number> {
        return this._tradeManager.cancelMany(user, ids)
            .then(async (cancelledTrades: Trade[]) => {
                for (let trade of cancelledTrades) {
                    await this.publishTrade(trade, "CANCEL", user);
                }

                return cancelledTrades.length;
            })
            .catch((err:any) => {
                this._logManager.error(err);
                return 0;
            });
    }

    public seedData() {

        const cryptoKey = process.env.ENCRYPTION_KEY;
        const cryptoIv = process.env.ENCRYPTION_IV;
        if (!cryptoKey || Buffer.byteLength(cryptoKey, "utf8") !== 16 ||
            !cryptoIv || Buffer.byteLength(cryptoIv, "utf8") !== 16) {
            throw new Error("Valid CRYPTO_KEY and CRYPTO_IV values are required.");
        }
        let mongoDBManager = this._tradeManager.getMongoDbManager();
        let seederService = new SeederService(this._logManager, this._cryptoManager,mongoDBManager);
        seederService.seedDatabase()
            .catch(() => {
                this._logManager.error("Database seeding failed", "SeederService");
                process.exitCode = 1;
            });
    }

    private async publishTrade(trade: Trade,tradeType:string,userId:string): Promise<void> {

        try {
            const room = RoomConstants.TRADES;
            const publishedTrade: Trade = { ...trade, trader: userId.trim().toLowerCase() };
            await this._socketManager.publish<Trade>(room, tradeType,publishedTrade);

            this._logManager.info(
                "Published Trade: room=" + room +
                ", event=" + tradeType +
                ", tradeId=" + (trade._id?.toString() ?? "") +
                ", symbol=" + trade.symbol +
                ", side=" + trade.side +
                ", quantity=" + trade.quantity +
                ", price=" + trade.price +
                ", status=" + trade.status,
                "TradeDataService.publishTrade"
            );
        } catch (err) {
            this._logManager.error(
                "Failed to publish or log trade event",
                "TradeDataService.publishTrade"
            );
        }
    }
}
