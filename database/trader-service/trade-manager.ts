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


    public updateTrade(user: string, id: string, trade: Trade): Promise<Trade | undefined> {
        const cleanId = id.trim();
        const cleanUser = user.trim();

        if (!cleanUser || !ObjectId.isValid(cleanId)) {
            return Promise.resolve(undefined);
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

                return collection.findOneAndUpdate(
                    { _id: new ObjectId(cleanId), trader: cleanUser },
                    { $set: updatedFields },
                    { returnDocument: "after", includeResultMetadata: false }
                );
            })
            .then((updatedTrade) => updatedTrade ?? undefined)
            .catch((error) => {
                this._logManager?.error(`[updateTrade] Failed to update trade ${cleanId} for ${cleanUser}: ${error}`);
                return undefined;
            });
    }


    public cancelTrade(user: string, id: string): Promise<Trade | undefined> {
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

                return collection.findOneAndUpdate(
                    { _id: new ObjectId(cleanId), trader: cleanUser, status: "ACTIVE" },
                    { $set: { status: "CANCELLED", updatedAt: new Date().toISOString() } },
                    { returnDocument: "after", includeResultMetadata: false }
                );
            })
            .then((cancelledTrade) => cancelledTrade ?? undefined)
            .catch((error) => {
                this._logManager?.error(`[cancelTrade] Failed to cancel trade ${cleanId} for ${cleanUser}: ${error}`);
                return undefined;
            });
    }


    public cancelMany(user: string, ids: string[]): Promise<Trade[]> {
        const cleanUser = user.trim();
        if (!cleanUser) {
            return Promise.resolve([]);
        }

        const validIds = new Set<string>();

        for (const id of ids) {
            if (typeof id === "string") {
                const cleanId = id.trim();

                if (ObjectId.isValid(cleanId)) {
                    validIds.add(new ObjectId(cleanId).toHexString());
                }
            }
        }

        const cancellations: Promise<Trade | undefined>[] = [];
        for (const tradeId of validIds) {
            cancellations.push(this.cancelTrade(cleanUser, tradeId));
        }

        return Promise.all(cancellations)
            .then((results) => {
                const cancelledTrades: Trade[] = [];

                for (const trade of results) {
                    if (trade) {
                        cancelledTrades.push(trade);
                    }
                }

                return cancelledTrades;
            })
            .catch((error) => {
                this._logManager?.error(`[cancelMany] Failed to cancel trades for ${cleanUser}: ${error}`);
                return [];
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


    /// <summary>
    /// Retrieves the page for a trade identified by its owner and document ID.
    /// At most one trade matches the filter.
    /// </summary>
    public getTradeById(
        user: string,
        id: string,
        pageNumber: number = TradePage.DefaultPageNumber,
        pageSize: number = TradePage.DefaultPageSize
    ): Promise<TradePage> {
        if (!TradePage.IsValidPagination(pageNumber, pageSize)) {
            return Promise.reject(new RangeError("Invalid trade pagination parameters."));
        }

        const cleanId = id.trim();
        const cleanUser = user.trim();

        if (!cleanUser || !ObjectId.isValid(cleanId)) {
            const result = new TradePage(pageNumber, pageSize);
            return Promise.resolve(result);
        }

        const filter: Filter<Trade> = {
            _id: new ObjectId(cleanId),
            trader: cleanUser,
        };

        const result = this.getTradePage(filter, pageNumber, pageSize);
        return result;
    }

    private static readonly _sortableFields: ReadonlySet<string> = new Set([
        "symbol",
        "trader",
        "side",
        "quantity",
        "price",
        "notional",
        "total",
        "book",
        "counterParty",
        "status",
        "updatedAt"
    ]);

    public static IsValidSortField(sortBy: string): boolean {
        return TradeManager._sortableFields.has(sortBy);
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
        pageSize: number = TradePage.DefaultPageSize,
        sortBy: string = "updatedAt",
        sortDir: "asc" | "desc" = "desc"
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

        const result = this.getTradePage(filter, pageNumber, pageSize, sortBy, sortDir);
        return result;
    }


    public getMongoDbManager() {
        return this._mongoDbManager
    }

    /// <summary>
    /// Applies the same pagination query, server-side sorting, and matching totals to any trade filter.
    /// </summary>
    private getTradePage(
        filter: Filter<Trade>,
        pageNumber: number,
        pageSize: number,
        sortBy: string = "updatedAt",
        sortDir: "asc" | "desc" = "desc"
    ): Promise<TradePage> {
        const skip = (pageNumber - 1) * pageSize;
        const cleanSortBy = TradeManager._sortableFields.has(sortBy) ? sortBy : "updatedAt";
        const direction: 1 | -1 = sortDir === "asc" ? 1 : -1;

        return this._mongoDbManager
            .connect()
            .then(() => {
                const db = this._mongoDbManager.getDb("MyTrades");
                const collection = db.collection<Trade>("trades");

                const fetchTrades: Promise<Trade[]> =
                    cleanSortBy === "notional" || cleanSortBy === "total"
                        ? collection.aggregate<Trade>([
                            { $match: filter },
                            { $addFields: { __computedNotional: { $multiply: ["$quantity", "$price"] } } },
                            { $sort: { __computedNotional: direction, _id: direction } },
                            { $skip: skip },
                            { $limit: pageSize },
                            { $project: { __computedNotional: 0 } }
                        ]).toArray()
                        : collection.find(filter)
                            .sort({ [cleanSortBy]: direction, _id: direction })
                            .skip(skip)
                            .limit(pageSize)
                            .toArray();

                return Promise.all([
                    collection.countDocuments(filter),
                    fetchTrades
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
                this._logManager?.error(`[getTradePage] Failed to fetch trades: ${error}`);
                const result = new TradePage(pageNumber, pageSize);
                return result;
            });
    }



}
