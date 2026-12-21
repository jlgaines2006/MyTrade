import { randomUUID, timingSafeEqual } from "node:crypto";
import { MongoDBManager } from "../database-shared/mongodb.manager";
import { User, UserProfile } from "../../backend/backend-models/user.model";
import {LogManager} from "../../backend/backend-shared/log.manager";
import {CryptoManager} from "../../backend/backend-shared/crypto.manager";

/// <summary>
/// Manages user accounts and authenticates users against the MyTrades database.
/// </summary>
export class UserManager {

    _mongoDbManager: MongoDBManager;
    _logManager:LogManager;
    _cryptoManager:CryptoManager;

    /// <summary>
    /// Initializes the shared database connection and the supplied encryption manager.
    /// </summary>
    constructor(logManager:LogManager, cryptoManager:CryptoManager) {
        this._mongoDbManager = MongoDBManager.getInstance(logManager,true);
        this._logManager=logManager;
        this._cryptoManager=cryptoManager;
    }

    /// <summary>
    /// Normalizes email addresses so account operations use the same document ID.
    /// </summary>
    public NormalizeEmailAddress(emailAddress: string): string {
        const normalizedEmailAddress = emailAddress.trim().toLowerCase();

        return normalizedEmailAddress;
    }

    /// <summary>
    /// Creates an account with the normalized email address as its ID and an
    /// encrypted password. Returns false if the account cannot be created.
    /// </summary>
    public CreateUser(
        emailAddress: string,
        password: string,
        firstName: string,
        lastName: string
    ): Promise<boolean> {
        const cleanEmail = this.NormalizeEmailAddress(emailAddress);
        const cleanFirstName = firstName.trim();
        const cleanLastName = lastName.trim();

        if (!cleanEmail || !password || !cleanFirstName || !cleanLastName) {
            return Promise.resolve(false);
        }

        return this._mongoDbManager
            .connect()
            .then(() => {
                const db = this._mongoDbManager.getDb("MyTrades");
                const collection = db.collection<User>("users");

                const newUser: User = {
                    _id: cleanEmail,
                    emailAddress: cleanEmail,
                    password: this._cryptoManager.Encrypt(password),
                    firstName: cleanFirstName,
                    lastName: cleanLastName,
                };

                return collection.insertOne(newUser);
            })
            .then((result) => {
                return result.acknowledged;
            })
            .catch(() => {
                this._logManager?.error("[CreateUser] Failed to create user.");
                return false;
            });
    }

    /// <summary>
    /// Retrieves the public profile associated with the login email address.
    /// Returns undefined if the user cannot be retrieved.
    /// </summary>
    public GetUser(emailAddress: string): Promise<UserProfile | undefined> {
        const cleanEmail = this.NormalizeEmailAddress(emailAddress);

        if (!cleanEmail) {
            return Promise.resolve(undefined);
        }

        return this._mongoDbManager
            .connect()
            .then(() => {
                const db = this._mongoDbManager.getDb("MyTrades");
                const collection = db.collection<User>("users");

                return collection.findOne<UserProfile>(
                    { _id: cleanEmail },
                    {
                        projection: {
                            _id: 1,
                            emailAddress: 1,
                            firstName: 1,
                            lastName: 1
                        }
                    }
                );

            })
            .then((user) => user ?? undefined)
            .catch(() => {
                this._logManager?.error("[GetUser] Failed to retrieve user.");
                return undefined;
            });
    }

    /// <summary>
    /// Deletes the account identified by the login email address and reports
    /// whether a user was deleted.
    /// </summary>
    public DeleteUser(emailAddress: string): Promise<boolean> {
        const cleanEmail = this.NormalizeEmailAddress(emailAddress);

        if (!cleanEmail) {
            return Promise.resolve(false);
        }

        return this._mongoDbManager
            .connect()
            .then(() => {
                const db = this._mongoDbManager.getDb("MyTrades");
                const collection = db.collection<User>("users");

                return collection.deleteOne({
                    _id: cleanEmail,
                });
            })
            .then((result) => result.acknowledged && result.deletedCount > 0)
            .catch(() => {
                this._logManager?.error("[DeleteUser] Failed to delete user.");
                return false;
            });
    }

    /// <summary>
    /// Verifies the supplied email address and password and returns a new GUID
    /// when the credentials match. Returns undefined if authentication fails.
    /// </summary>
    public AuthenticateUser(
        emailAddress: string,
        password: string
    ): Promise<string | undefined> {
        const cleanEmail = this.NormalizeEmailAddress(emailAddress);

        if (!cleanEmail || !password) {
            return Promise.resolve(undefined);
        }

        return this._mongoDbManager
            .connect()
            .then(() => {
                const db = this._mongoDbManager.getDb("MyTrades");
                const collection = db.collection<User>("users");

                return collection.findOne({
                    _id: cleanEmail,
                });
            })
            .then((user) => {
                if (!user) {
                    return undefined;
                }

                const decryptedPassword = this._cryptoManager.Decrypt(user.password);
                const storedPassword = Buffer.from(decryptedPassword);
                const suppliedPassword = Buffer.from(password);

                if (storedPassword.length !== suppliedPassword.length) {
                    return undefined;
                }
                if (!timingSafeEqual(storedPassword, suppliedPassword)) {
                    return undefined;
                }

                const token = randomUUID();
                return token;
            })
            .catch(() => {
                this._logManager?.error("[AuthenticateUser] Authentication failed.");
                return undefined;
            });
    }

}
