import express, { Router, Request, Response } from "express";
import { UserDataService } from "../services/user-data.service";
import { LogManager } from "../../backend-shared/log.manager";
import { SocketManager } from "../../backend-shared/socket.manager";
import { TradeManager } from "../../../database/trader-service/trade-manager";
import { UserManager } from "../../../database/trader-service/user-manager";
import { TokenValidationResult } from "../../backend-models/token-validation.model";

/// <summary>
/// Exposes account creation, authentication and authenticated user operations.
/// </summary>
export class UserController {

    public router: Router = express.Router();
    private _userDataService: UserDataService;
    private _logManager: LogManager;

    /// <summary>
    /// Initializes the user data service and registers the account routes.
    /// </summary>
    constructor(
        logManager: LogManager,
        socketManager: SocketManager,
        tradeManager: TradeManager,
        userManager: UserManager,
        userDataService?: UserDataService
    ) {
        this._logManager = logManager;
        this._userDataService =
            userDataService ?? new UserDataService(
                logManager, socketManager, tradeManager, userManager
            );

        this.initializeRoutes();
    }

    /// <summary>
    /// Registers the account and authentication endpoints with the Express router.
    /// </summary>
    public initializeRoutes(): void {
        this.router.post("/v1/users",
            (req: Request, res: Response) => this.CreateUser(req, res));

        this.router.get("/v1/users",
            (req: Request, res: Response) => this.GetUser(req, res));

        this.router.delete("/v1/users",
            (req: Request, res: Response) => this.DeleteUser(req, res));

        this.router.post("/v1/users/authenticate",
            (req: Request, res: Response) => this.AuthenticateUser(req, res));

        this.router.post("/v1/users/validate",
            (req: Request, res: Response) => this.Validate(req, res));
    }

    /// <summary>
    /// Reports token validity, the authenticated user and the expiry.
    /// The refreshExpiry query parameter controls renewal of the inactivity timer.
    /// </summary>
    public Validate(req: Request, res: Response): void {
        try {
            const token = req.body?.token;
            const refreshExpiryQuery = req.query.refreshExpiry;

            if (typeof token !== "string" || !token.trim() ||
                (refreshExpiryQuery !== undefined && refreshExpiryQuery !== "true" &&
                    refreshExpiryQuery !== "false")) {
                res.status(400).json(new TokenValidationResult());
                return;
            }

            const refreshExpiry = refreshExpiryQuery !== "false";
            const result = this._userDataService.ValidateToken(token, refreshExpiry);

            res.json(result);
        } catch (err) {
            this._logManager.error("UserController.Validate failed");
            res.status(500).json(new TokenValidationResult());
        }
    }

    /// <summary>
    /// Resolves the account email address from the bearer token.
    /// Returns undefined and sends an HTTP error when authorization fails.
    /// </summary>
    private authorizeUser(
        req: Request,
        res: Response
    ): string | undefined {
        const authorization = req.headers.authorization;

        if (!authorization || !authorization.startsWith("Bearer ")) {
            res.status(401).json({ message: "Authorization required" });
            return undefined;
        }

        const token = authorization.substring("Bearer ".length);
        const userId = this._userDataService.GetUserIdByToken(token);

        if (!userId) {
            res.status(401).json({ message: "Invalid or expired token" });
            return undefined;
        }

        return userId;
    }

    /// <summary>
    /// Validates the registration details and creates a user account.
    /// </summary>
    public async CreateUser(req: Request, res: Response): Promise<void> {
        try {
            const { emailAddress, password, firstName, lastName } =
                req.body ?? {};

            if (typeof emailAddress !== "string" || !emailAddress.trim() ||
                typeof password !== "string" || !password ||
                typeof firstName !== "string" || !firstName.trim() ||
                typeof lastName !== "string" || !lastName.trim()) {
                res.status(400).json({ message: "All user fields are required" });
                return;
            }

            const created = await this._userDataService.CreateUser(
                emailAddress, password, firstName, lastName
            );

            if (!created) {
                res.status(400).json({ message: "Failed to create user" });
                return;
            }

            res.status(201).json({ success: true });
        } catch (err) {
            this._logManager.error("UserController.CreateUser failed");
            res.status(500).json({ message: "Failed to create user" });
        }
    }

    /// <summary>
    /// Retrieves the authenticated user's public account details.
    /// </summary>
    public async GetUser(req: Request, res: Response): Promise<void> {
        try {
            const emailAddress = this.authorizeUser(req, res);
            if (!emailAddress) {
                return;
            }

            const user = await this._userDataService.GetUser(emailAddress);

            if (!user) {
                res.status(404).json({ message: "User not found" });
                return;
            }

            res.json(user);
        } catch (err) {
            this._logManager.error("UserController.GetUser failed");
            res.status(500).json({ message: "Failed to retrieve user" });
        }
    }

    /// <summary>
    /// Deletes the authenticated user's account and revokes its tokens.
    /// </summary>
    public async DeleteUser(req: Request, res: Response): Promise<void> {
        try {
            const emailAddress = this.authorizeUser(req, res);
            if (!emailAddress) {
                return;
            }

            const deleted = await this._userDataService.DeleteUser(emailAddress);

            if (!deleted) {
                res.status(404).json({ message: "User not found" });
                return;
            }

            res.json({ success: true });
        } catch (err) {
            this._logManager.error("UserController.DeleteUser failed");
            res.status(500).json({ message: "Failed to delete user" });
        }
    }

    /// <summary>
    /// Authenticates the supplied credentials and returns a bearer token on success.
    /// </summary>
    public async AuthenticateUser(req: Request, res: Response): Promise<void> {
        try {
            const { emailAddress, password } = req.body ?? {};

            if (typeof emailAddress !== "string" || !emailAddress.trim() ||
                typeof password !== "string" || !password) {
                res.status(400).json({ message: "Credentials are required" });
                return;
            }

            const token = await this._userDataService.AuthenticateUser(
                emailAddress, password
            );

            if (!token) {
                res.status(401).json({ message: "Invalid credentials" });
                return;
            }

            res.json({ token: token });
        } catch (err) {
            this._logManager.error("UserController.AuthenticateUser failed");
            res.status(500).json({ message: "Authentication failed" });
        }
    }
}
