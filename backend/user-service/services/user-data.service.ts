import {LogManager} from "../../backend-shared/log.manager";
import {SocketManager} from "../../backend-shared/socket.manager";
import {BaseService} from "./base.service";
import {TradeManager} from "../../../database/trader-service/trade-manager";
import {UserManager} from "../../../database/trader-service/user-manager";
import {UserProfile} from "../../backend-models/user.model";
import {TokenDataService} from "./token-data.service";
import {TokenValidationResult} from "../../backend-models/token-validation.model";

/// <summary>
/// Provides account and authentication operations through the UserManager.
/// </summary>
export class UserDataService extends BaseService{

    protected _userManager: UserManager;
    protected _tokenDataService: TokenDataService;

    /// <summary>
    /// Initializes the inherited trade service dependencies and user manager.
    /// </summary>
    constructor(
        logManager: LogManager,
        socketManager: SocketManager,
        tradeManager: TradeManager,
        userManager: UserManager
    ) {
        super(logManager, socketManager, tradeManager);
        this._userManager = userManager;
        this._tokenDataService = TokenDataService.getInstance(
            logManager, socketManager, tradeManager
        );
    }

    /// <summary>
    /// Creates an account for the supplied email address and personal details.
    /// </summary>
    public CreateUser(
        emailAddress: string,
        password: string,
        firstName: string,
        lastName: string
    ): Promise<boolean> {
        return this._userManager.CreateUser(
            emailAddress, password, firstName, lastName
        )
            .then((created: boolean) => {
                return created;
            })
            .catch(() => {
                this._logManager.error("[CreateUser] Failed to create user.");
                return false;
            });
    }

    /// <summary>
    /// Retrieves the public user profile without disclosing the password.
    /// </summary>
    public GetUser(emailAddress: string): Promise<UserProfile | undefined> {
        return this._userManager.GetUser(emailAddress)
            .then((user: UserProfile | undefined) => {
                return user;
            })
            .catch(() => {
                this._logManager.error("[GetUser] Failed to retrieve user.");
                return undefined;
            });
    }

    /// <summary>
    /// Deletes the account identified by its login email address and removes its tokens.
    /// </summary>
    public DeleteUser(emailAddress: string): Promise<boolean> {
        return this._userManager.DeleteUser(emailAddress)
            .then((deleted: boolean) => {
                if (deleted) {
                    const cleanEmail = this._userManager.NormalizeEmailAddress(emailAddress);

                    this._tokenDataService.removeUserTokens(cleanEmail);
                }

                return deleted;
            })
            .catch(() => {
                this._logManager.error("[DeleteUser] Failed to delete user.");
                return false;
            });
    }

    /// <summary>
    /// Authenticates the supplied credentials and stores the returned GUID with the user ID.
    /// </summary>
    public AuthenticateUser(
        emailAddress: string,
        password: string
    ): Promise<string | undefined> {
        return this._userManager.AuthenticateUser(emailAddress, password)
            .then((token: string | undefined) => {
                if (token) {
                    const userId = this._userManager.NormalizeEmailAddress(emailAddress);
                    this._tokenDataService.storeToken(token, userId);
                }

                return token;
            })
            .catch(() => {
                this._logManager.error("[AuthenticateUser] Authentication failed.");
                return undefined;
            });
    }

    /// <summary>
    /// Retrieves the user ID and refreshes the token's inactivity timer.
    /// Returns undefined when the token is unknown or expired.
    /// </summary>
    public GetUserIdByToken(token: string): string | undefined {
        const userId = this._tokenDataService.getUserIdByToken(token);

        return userId;
    }

    /// <summary>
    /// Returns the validity, user ID and expiry of a token for requesting services.
    /// </summary>
    public ValidateToken(token: string, refreshExpiry: boolean = true): TokenValidationResult {
        const result = this._tokenDataService.validateToken(token, refreshExpiry);

        return result;
    }

}
