import { BaseService } from "./base.service";
import { LogManager } from "../../backend-shared/log.manager";
import { SocketManager } from "../../backend-shared/socket.manager";
import { TradeManager } from "../../../database/trader-service/trade-manager";
import { Trade } from "../../backend-models/trade.model";
import { TradePage } from "../../backend-models/trade-page.model";

export class TradeDataService extends BaseService {

    constructor(logManager: LogManager, socketManager: SocketManager, tradeManager: TradeManager) {
        super(logManager, socketManager, tradeManager);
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
    /// Retrieves a page of trades matching the user, status and side filters.
    /// </summary>
    public getTradesByUser(
        user: string,
        status: string = "",
        side: string = "",
        pageNumber: number = TradePage.DefaultPageNumber,
        pageSize: number = TradePage.DefaultPageSize
    ): Promise<TradePage> {
        return this._tradeManager.getTrades(user, status, side, pageNumber, pageSize)
            .then((tradePage:TradePage) => {
                return tradePage;
            })
            .catch((err:any) => {
                this._logManager.error(err);
                const result = new TradePage(pageNumber, pageSize);
                return result;
            });
    }

    public getTradeById(user: string, id: string): Promise<Trade | undefined> {
        return this._tradeManager.getTradeById(user, id)
            .then((trade:any) => {
                return trade;
            })
            .catch((err:any) => {
                this._logManager.error(err);
                return undefined;
            });
    }

    public addTrade(user: string, trade: Trade): Promise<Trade | undefined> {
        return this._tradeManager.addTrade(user, trade)
            .then((createdTrade:any) => {
                return createdTrade;
            })
            .catch((err:any) => {
                this._logManager.error(err);
                return undefined;
            });
    }

    public updateTrade(user: string, id: string, trade: Trade): Promise<boolean> {
        return this._tradeManager.updateTrade(user, id, trade)
            .then((updated:boolean) => {
                return updated;
            })
            .catch((err:any) => {
                this._logManager.error(err);
                return false;
            });
    }

    public cancelTrade(user: string, id: string): Promise<boolean> {
        return this._tradeManager.cancelTrade(user, id)
            .then((cancelled:boolean) => {
                return cancelled;
            })
            .catch((err:any) => {
                this._logManager.error(err);
                return false;
            });
    }

    public cancelMany(user: string, ids: string[]): Promise<number> {
        return this._tradeManager.cancelMany(user, ids)
            .then((count:number) => {
                return count;
            })
            .catch((err:any) => {
                this._logManager.error(err);
                return 0;
            });
    }

    public deleteTrade(user: string, id: string): Promise<boolean> {
        return this._tradeManager.deleteTrade(user, id)
            .then((deleted:boolean) => {
                return deleted;
            })
            .catch((err:any) => {
                this._logManager.error(err);
                return false;
            });
    }

    public deleteMany(user: string, ids: string[]): Promise<number> {
        return this._tradeManager.deleteMany(user, ids)
            .then((count:number) => {
                return count;
            })
            .catch((err:any) => {
                this._logManager.error(err);
                return 0;
            });
    }
}
