import { MongoClient, ServerApiVersion } from "mongodb";
import type { Db, MongoClientOptions } from "mongodb";

export class MongoDBManager {
    private static _instance: MongoDBManager | undefined;

    private readonly _client: MongoClient;
    private readonly _logging: boolean;
    private _isConnected: boolean = false;

    private constructor(
        uri: string,
        logging: boolean = true,
        options: MongoClientOptions = {}
    ) {
        if (!uri || uri.trim().length === 0) {
            throw new Error("MongoDB URI is required.");
        }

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
                console.log(`[MongoDB] ${event.commandName} (${event.databaseName})`);
            });
            this._client.on("commandFailed", (event) => {
                console.error(
                    `[MongoDB] ${event.commandName} failed (${event.duration}ms):`,
                    event.failure
                );
            });
        }
    }

    // Creates a separate connection instance without overwriting the global singleton
    public static createNewConnection(
        uri: string,
        logging: boolean = true,
        options: MongoClientOptions = {}
    ): MongoDBManager {
        return new MongoDBManager(uri, logging, options);
    }

    public static getInstance(
        uri: string,
        logging: boolean = true,
        options: MongoClientOptions = {}
    ): MongoDBManager {
        if (!MongoDBManager._instance) {
            MongoDBManager._instance = new MongoDBManager(uri, logging, options);
        }
        return MongoDBManager._instance;
    }

    public static getClient(): MongoClient {
        if (!MongoDBManager._instance) {
            throw new Error(
                "MongoDBManager has not been initialized. Call getInstance(uri) first."
            );
        }
        return MongoDBManager._instance.getClient();
    }

    public static getDb(dbName?: string): Db {
        if (!MongoDBManager._instance) {
            throw new Error(
                "MongoDBManager has not been initialized. Call getInstance(uri) first."
            );
        }
        return MongoDBManager._instance.getDb(dbName);
    }

    public connect(): MongoClient {
        if (!this._isConnected) {
            this._client
                .connect()
                .then((client) => {
                    if (this._logging) {
                        console.log("[MongoDB] Connected.");
                    }
                    this._isConnected = true;
                    return client;
                })
                .catch((err) => {
                    this._isConnected =false;
                    throw err;
                });
        }
        return this._client;
    }

    public getClient(): MongoClient {
        return this._client;
    }

    public getDb(dbName?: string): Db {
        return dbName ? this._client.db(dbName) : this._client.db();
    }

    public close(): Promise<void> {
        return this._client
            .close()
            .then(() => {
                if (this._logging) {
                    console.log("[MongoDB] Connection closed.");
                }
            })
            .finally(() => {
                this._isConnected =false;
                if (MongoDBManager._instance === this) {
                    MongoDBManager._instance = undefined;
                }
            });
    }
}