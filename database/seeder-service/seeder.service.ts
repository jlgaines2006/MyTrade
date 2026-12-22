import { AnyBulkWriteOperation, Db, ObjectId } from "mongodb";
import { createHash } from "node:crypto";
import { MongoDBManager } from "../database-shared/mongodb.manager";
import { LogManager } from "../../backend/backend-shared/log.manager";
import { CryptoManager } from "../../backend/backend-shared/crypto.manager";
import { User } from "../../backend/backend-models/user.model";
import { Trade } from "../../backend/backend-models/trade.model";

/// <summary>
/// Initializes the database collections and inserts synthetic development data.
/// </summary>
export class SeederService {

    private _mongoDbManager: MongoDBManager;
    private _logManager: LogManager;
    private _cryptoManager: CryptoManager;

    private static readonly _userCount = 5;
    private static readonly _tradeCount = 1000;

    // Sample accounts .
    //
    // trader1@mytrade.com
    // trader2@mytrade.com
    // trader3@mytrade.com
    // trader4@mytrade.com
    // trader5@mytrade.com
    //
    // Demo password for all five accounts: MyTradeDemo!2026

    private static readonly _seedPassword = "MyTradeDemo!2026";

    /// <summary>
    /// Initializes the shared database connection and encryption manager.
    /// </summary>
    constructor(logManager: LogManager, cryptoManager: CryptoManager,mongoDbManager:MongoDBManager) {
        this._mongoDbManager = mongoDbManager
        this._logManager = logManager;
        this._cryptoManager = cryptoManager;
    }

    /// <summary>
    /// Creates indexes and inserts the development users and trades.
    /// </summary>
    public seedDatabase(): Promise<void> {
        return this._mongoDbManager
            .connect()
            .then(() => {
                const db = this._mongoDbManager.getDb("MyTrades");
                const users = this.createSeedUsers();

                return this.createUsersCollection(db)
                    .then(() => {
                        return this.createTradesCollection(db);
                    })
                    .then(() => {
                        return this.seedUsers(db, users);
                    })
                    .then(() => {
                        return this.seedTrades(db, users);
                    });
            })
            .then(() => {
                this._logManager.info("Database seeding completed", "SeederService");
            });
    }

    /// <summary>
    /// Creates the user collection indexes.
    /// </summary>
    private createUsersCollection(db: Db): Promise<void> {

        const collection = db.collection<User>("users");

        return collection.createIndexes([
            { key: { emailAddress: 1 } },
            { key: { firstName: 1 } },
            { key: { lastName: 1 } }
        ])
            .then(() => {
                this._logManager.info("Users collection ready", "SeederService");
            });
    }

    /// <summary>
    /// Creates individual and compound trade indexes.
    /// </summary>
    private createTradesCollection(db: Db): Promise<void> {

        const collection = db.collection<Trade>("trades");

        return collection.createIndexes([
            { key: { side: 1 } },
            { key: { symbol: 1 } },
            { key: { status: 1 } },
            { key: { book: 1 } },
            { key: { counterParty: 1 } },
            { key: { updatedAt: -1, _id: -1 } },

            { key: { trader: 1, _id: -1 } },
            { key: { trader: 1, status: 1, _id: -1 } },
            { key: { trader: 1, side: 1, _id: -1 } },
            { key: { trader: 1, status: 1, side: 1, _id: -1 } }
        ])
            .then(() => {
                this._logManager.info("Trades collection ready", "SeederService");
            });
    }

    /// <summary>
    /// Generates five synthetic users with encrypted passwords.
    /// </summary>
    private createSeedUsers(): User[] {

        const users: User[] = [];

        for (let index = 1; index <= SeederService._userCount; index++) {

            const user = new User();

            user.emailAddress = "trader" + index + "@mytrade.com";
            user._id = user.emailAddress;
            user.firstName = "Trader";
            user.lastName = index.toString();
            user.password = this._cryptoManager.Encrypt(
                SeederService._seedPassword
            );

            users.push(user);
        }

        return users;
    }

    /// <summary>
    /// Inserts the missing seed users without overwriting existing accounts.
    /// </summary>
    private seedUsers(db: Db, users: User[]): Promise<void> {

        const collection = db.collection<User>("users");
        const operations: AnyBulkWriteOperation<User>[] = [];

        for (const user of users) {
            operations.push({
                updateOne: {
                    filter: { _id: user._id },
                    update: { $setOnInsert: user },
                    upsert: true
                }
            });
        }

        return collection.bulkWrite(operations)
            .then((result) => {
                this._logManager.info(
                    "Users inserted: " + result.upsertedCount,
                    "SeederService.seedUsers"
                );
            });
    }

    /// <summary>
    /// Generates and inserts one thousand trades distributed across five users.
    /// </summary>
    private seedTrades(db: Db, users: User[]): Promise<void> {

        const collection = db.collection<Trade>("trades");
        const operations: AnyBulkWriteOperation<Trade>[] = [];

        const symbols = ["AAPL", "MSFT", "NVDA", "TSLA"];
        const basePrices = [250, 550, 150, 350];
        const books = ["BOOK-01", "BOOK-02"];
        const counterparties = ["CP-01", "CP-02", "CP-03"];

        const idPrefix = createHash("sha256")
            .update("MyTrade.seed.trades")
            .digest("hex")
            .substring(0, 16);

        const seedTime = Date.now();

        for (let index = 0; index < SeederService._tradeCount; index++) {

            const tradeNumber = index + 1;
            const user = users[index % users.length];
            const tradeIndex = Math.floor(index / users.length);
            const symbolIndex = tradeIndex % symbols.length;

            const trade = new Trade();

            trade._id = new ObjectId(
                idPrefix + tradeNumber.toString(16).padStart(8, "0")
            );

            trade.trader = user._id;
            trade.symbol = symbols[symbolIndex];
            trade.quantity = ((tradeIndex % 10) + 1) * 10;
            trade.price = basePrices[symbolIndex] + (tradeIndex % 50) * 0.25;
            trade.book = books[Math.floor(tradeIndex / 2) % books.length];
            trade.counterParty = counterparties[tradeIndex % counterparties.length];

            if (Math.floor(tradeIndex / symbols.length) % 2 === 0) {
                trade.side = "BUY";
            } else {
                trade.side = "SELL";
            }

            if (tradeIndex % 5 === 0) {
                trade.status = "CANCELLED";
            } else {
                trade.status = "ACTIVE";
            }

            trade.tradeTimestamp = new Date(
                seedTime - (SeederService._tradeCount - tradeNumber) * 60_000
            ).toISOString();

            trade.updatedAt = trade.tradeTimestamp;

            operations.push({
                updateOne: {
                    filter: { _id: trade._id },
                    update: { $setOnInsert: trade },
                    upsert: true
                }
            });
        }

        return collection.bulkWrite(operations)
            .then((result) => {
                this._logManager.info(
                    "Trades inserted: " + result.upsertedCount,
                    "SeederService.seedTrades"
                );
            });
    }
}
