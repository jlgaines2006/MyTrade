import { Price } from "../../backend/backend-models/price.model"
import { MongoDBManager } from "../database-shared/mongodb.manager";
import { Trade } from "../../backend/backend-models/trade.model";
import { TradePage } from "../../backend/backend-models/trade-page.model";
import {LogManager} from "../../backend/backend-shared/log.manager";
import {Filter, ObjectId} from "mongodb";

export class TradeManager {

    _mongoDbManager: MongoDBManager;
    _logManager:LogManager;


    constructor(logManager:LogManager) {
        this._mongoDbManager = MongoDBManager.getInstance(logManager,true);
        this._logManager=logManager;

    }



    public addTrade(user: string, trade: Trade): Promise<Trade | undefined> {
        const newTrade: Trade = {
            ...trade,
            trader: user.trim() || trade.trader,
            tradeTimestamp: trade.tradeTimestamp || new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };

        delete newTrade._id;

        return this._mongoDbManager
            .connect()
            .then(() => {
                const db = this._mongoDbManager.getDb("MyTrades");
                const collection = db.collection<Trade>("trades");

                // Spread { ...newTrade } so insertOne attaches _id to the copy, keeping newTrade clean
                return collection.insertOne({ ...newTrade });
            })
            .then((result) => {
                if (!result.acknowledged) {
                    return undefined;
                }
                return { ...newTrade, _id: result.insertedId };
            })
            .catch((error) => {
                this._logManager?.error(`[addTrade] Failed to insert trade for ${user}: ${error}`);
                return undefined;
            });
    }


    public updateTrade(user: string, id: string, trade: Trade): Promise<boolean> {
        const cleanId = id.trim();
        const cleanUser = user.trim();

        if (!cleanUser || !ObjectId.isValid(cleanId)) {
            return Promise.resolve(false);
        }

        const updatedFields: Partial<Trade> = {
            symbol: trade.symbol,
            quantity: trade.quantity,
            price: trade.price,
            side: trade.side,
            tradeTimestamp: trade.tradeTimestamp,
            status: trade.status,
            updatedAt: new Date().toISOString(),
        };

        return this._mongoDbManager
            .connect()
            .then(() => {
                const db = this._mongoDbManager.getDb("MyTrades");
                const collection = db.collection<Trade>("trades");

                return collection.updateOne(
                    { _id: new ObjectId(cleanId), trader: cleanUser },
                    { $set: updatedFields }
                );
            })
            .then((result) => result.acknowledged && result.matchedCount > 0)
            .catch((error) => {
                this._logManager?.error(`[updateTrade] Failed to update trade ${cleanId} for ${cleanUser}: ${error}`);
                return false;
            });
    }


    public cancelTrade(user: string, id: string): Promise<boolean> {
        const cleanId = id.trim();
        const cleanUser = user.trim();

        if (!cleanUser || !ObjectId.isValid(cleanId)) {
            return Promise.resolve(false);
        }

        return this._mongoDbManager
            .connect()
            .then(() => {
                const db = this._mongoDbManager.getDb("MyTrades");
                const collection = db.collection<Trade>("trades");

                return collection.updateOne(
                    { _id: new ObjectId(cleanId), trader: cleanUser, status: "ACTIVE" },
                    { $set: { status: "CANCELLED", updatedAt: new Date().toISOString() } }
                );
            })
            .then((result) => result.acknowledged && result.matchedCount > 0)
            .catch((error) => {
                this._logManager?.error(`[cancelTrade] Failed to cancel trade ${cleanId} for ${cleanUser}: ${error}`);
                return false;
            });
    }


    public cancelMany(user: string, ids: string[]): Promise<number> {
        const cleanUser = user.trim();
        const validObjectIds = ids
            .map((id) => id.trim())
            .filter((id) => ObjectId.isValid(id))
            .map((id) => new ObjectId(id));

        if (!cleanUser || validObjectIds.length === 0) {
            return Promise.resolve(0);
        }

        return this._mongoDbManager
            .connect()
            .then(() => {
                const db = this._mongoDbManager.getDb("MyTrades");
                const collection = db.collection<Trade>("trades");

                return collection.updateMany(
                    {
                        _id: { $in: validObjectIds },
                        trader: cleanUser,
                        status: "ACTIVE",
                    },
                    {
                        $set: {
                            status: "CANCELLED",
                            updatedAt: new Date().toISOString(),
                        },
                    }
                );
            })
            .then((result) => (result.acknowledged ? result.modifiedCount : 0))
            .catch((error) => {
                this._logManager?.error(`[cancelMany] Failed to cancel trades for ${cleanUser}: ${error}`);
                return 0;
            });
    }

    public deleteTrade(user: string, id: string): Promise<boolean> {
        const cleanId = id.trim();
        const cleanUser = user.trim();

        if (!cleanUser || !ObjectId.isValid(cleanId)) {
            return Promise.resolve(false);
        }

        return this._mongoDbManager
            .connect()
            .then(() => {
                const db = this._mongoDbManager.getDb("MyTrades");
                const collection = db.collection<Trade>("trades");

                return collection.deleteOne({
                    _id: new ObjectId(cleanId),
                    trader: cleanUser,
                });
            })
            .then((result) => result.acknowledged && result.deletedCount > 0)
            .catch((error) => {
                this._logManager?.error(`[deleteTrade] Failed to delete trade ${cleanId} for ${cleanUser}: ${error}`);
                return false;
            });
    }




    public deleteMany(user: string, ids: string[]): Promise<number> {
        const cleanUser = user.trim();
        const validObjectIds = ids
            .map((id) => id.trim())
            .filter((id) => ObjectId.isValid(id))
            .map((id) => new ObjectId(id));

        if (!cleanUser || validObjectIds.length === 0) {
            return Promise.resolve(0);
        }

        return this._mongoDbManager
            .connect()
            .then(() => {
                const db = this._mongoDbManager.getDb("MyTrades");
                const collection = db.collection<Trade>("trades");

                return collection.deleteMany({
                    _id: { $in: validObjectIds },
                    trader: cleanUser,
                });
            })
            .then((result) => (result.acknowledged ? result.deletedCount : 0))
            .catch((error) => {
                this._logManager?.error(`[deleteMany] Failed to delete trades for ${cleanUser}: ${error}`);
                return 0;
            });
    }


    public getTradeById(user: string, id: string): Promise<Trade | undefined> {
        const cleanId = id.trim();
        const cleanUser = user.trim();

        if (!cleanUser || !ObjectId.isValid(cleanId)) {
            return Promise.resolve(undefined);
        }

        return this._mongoDbManager
            .connect()
            .then(() => {
                const db = this._mongoDbManager.getDb("MyTrades");
                const collection = db.collection<Trade>("trades");

                return collection.findOne({
                    _id: new ObjectId(cleanId),
                    trader: cleanUser,
                });
            })
            .then((trade) => trade ?? undefined)
            .catch((error) => {
                this._logManager?.error(`[getTradeById] Failed to fetch trade ${cleanId} for ${cleanUser}: ${error}`);
                return undefined;
            });
    }

    /// <summary>
    /// Retrieves a page of matching trades and the total number of matching pages.
    /// The page number starts at one.
    /// </summary>
    public getTrades(
        user: string = "",
        status: string = "",
        side: string = "",
        pageNumber: number = TradePage.DefaultPageNumber,
        pageSize: number = TradePage.DefaultPageSize
    ): Promise<TradePage> {
        if (!TradePage.IsValidPagination(pageNumber, pageSize)) {
            return Promise.reject(new RangeError("Invalid trade pagination parameters."));
        }

        const filter: Filter<Trade> = {};

        if (user.trim() !== "") {
            filter.trader = user.trim();
        }
        if (status.trim() !== "") {
            filter.status = status.trim() as Trade["status"];
        }
        if (side.trim() !== "") {
            filter.side = side.trim() as Trade["side"];
        }

        const skip = (pageNumber - 1) * pageSize;

        return this._mongoDbManager
            .connect()
            .then(() => {
                const db = this._mongoDbManager.getDb("MyTrades");
                const collection = db.collection<Trade>("trades");

                return Promise.all([
                    collection.countDocuments(filter),
                    collection.find(filter)
                        .sort({ _id: -1 })
                        .skip(skip)
                        .limit(pageSize)
                        .toArray()
                ]);
            })
            .then(([totalItems, trades]) => {
                const result = new TradePage(pageNumber, pageSize);
                result.totalItems = totalItems;
                result.totalPages = Math.ceil(totalItems / pageSize);
                result.trades = trades;

                return result;
            })
            .catch((error) => {
                this._logManager?.error(`[getTrades] Failed to fetch trades: ${error}`);
                const result = new TradePage(pageNumber, pageSize);
                return result;
            });
    }


}
