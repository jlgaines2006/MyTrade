import { MongoClient, ServerApiVersion } from "mongodb";
import type { Db, MongoClientOptions } from "mongodb";
import { LogManager } from "../../backend/backend-shared/log.manager";

export class MongoDBManager {

    private static _instance: MongoDBManager | undefined;

    private readonly _client: MongoClient;
    private readonly _logging: boolean;
    private _isConnected: boolean = false;
    private readonly _logManager: LogManager;

    private constructor(
        logManager: LogManager,
        logging: boolean = true,
        options?: MongoClientOptions
    ) {
        const uri = process.env.MONGODB_URI;
        if (!uri || uri.trim().length === 0) {
            throw new Error("MongoDB URI is required.");
        }

        this._logManager = logManager;
        this._logging = logging;
        this._client = new MongoClient(uri, {
            serverApi: {
                version: ServerApiVersion.v1,
                strict: true,
                deprecationErrors: true,
            },
            monitorCommands: logging,
            ...options,
        });

        if (this._logging) {
            this._client.on("commandStarted", (event) => {
                this._logManager.info(`[MongoDB] ${event.commandName} ${event.databaseName}`);
            });
            this._client.on("commandFailed", (event) => {
                this._logManager.error(`[MongoDB] ${event.commandName} ${event.databaseName}`);
            });
        }
    }

    // Creates a separate connection instance without overwriting the global singleton
    public static createNewConnection(
        logManager: LogManager,
        logging: boolean = true,
        options?: MongoClientOptions
    ): MongoDBManager {
        return new MongoDBManager(logManager, logging, options);
    }

    public static getInstance(
        logManager: LogManager,
        logging: boolean = true,
        options?: MongoClientOptions
    ): MongoDBManager {
        if (!MongoDBManager._instance) {
            MongoDBManager._instance = new MongoDBManager(logManager, logging, options);
        }
        return MongoDBManager._instance;
    }

    public static getClient(): MongoClient {
        if (!MongoDBManager._instance) {
            throw new Error(
                "MongoDBManager has not been initialized. Call getInstance() first."
            );
        }
        return MongoDBManager._instance.getClient();
    }

    public static getDb(dbName?: string): Db {
        if (!MongoDBManager._instance) {
            throw new Error(
                "MongoDBManager has not been initialized. Call getInstance() first."
            );
        }
        return MongoDBManager._instance.getDb(dbName);
    }

    public async connect(): Promise<MongoClient> {
        if (!this._isConnected) {
            try {
                const client = await this._client.connect();
                this._isConnected = true;
                if (this._logging) {
                    this._logManager.info("[MongoDB] Connected.");
                }
                return client;
            } catch (err) {
                this._isConnected = false;
                if (this._logging) {
                    this._logManager.error("[MongoDB] Connection failed.");
                }
                throw err;
            }
        }
        return this._client;
    }

    public getClient(): MongoClient {
        return this._client;
    }

    public getDb(dbName?: string): Db {
        return dbName ? this._client.db(dbName) : this._client.db();
    }

    public async close(): Promise<void> {
        try {
            await this._client.close();
            if (this._logging) {
                this._logManager.info("[MongoDB] Connection closed.");
            }
        } finally {
            this._isConnected = false;
            if (MongoDBManager._instance === this) {
                MongoDBManager._instance = undefined;
            }
        }
    }
}
