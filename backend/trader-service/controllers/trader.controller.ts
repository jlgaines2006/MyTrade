import express, { Router, Request, Response } from "express";
import { TradeDataService } from "../services/trade.data.service";
import { LogManager } from "../../backend-shared/log.manager";
import { SocketManager } from "../../backend-shared/socket.manager";
import { TradeManager } from "../../../database/trader-service/trade-manager";
import { Trade } from "../../backend-models/trade.model";
import { TradePage } from "../../backend-models/trade-page.model";

export class TraderController {

    public router: Router = express.Router();
    private _traderDataService: TradeDataService;
    private _logManager: LogManager;

    constructor(
        logManager: LogManager,
        socketManager: SocketManager,
        tradeManager: TradeManager,
        tradeDataService: TradeDataService
    ) {
        this._logManager = logManager;
        this._traderDataService = tradeDataService;
        this.initializeRoutes();
    }

    public initializeRoutes(): void {
        // Read routes
        this.router.get("/v1/trades/all", (req: Request, res: Response) => this.getAllTrades(req, res));
        this.router.get("/v1/trades/trader", (req: Request, res: Response) => this.getTradesByUser(req, res));
        this.router.get("/v1/trades/:id", (req: Request, res: Response) => this.getTradeById(req, res));

        // Create & Update routes
        this.router.post("/v1/trades", (req: Request, res: Response) => this.addTrade(req, res));
        this.router.put("/v1/trades/:id", (req: Request, res: Response) => this.updateTrade(req, res));

        // Cancel routes
        this.router.patch("/v1/trades/:id/cancel", (req: Request, res: Response) => this.cancelTrade(req, res));
        this.router.patch("/v1/trades/trader/cancel-many", (req: Request, res: Response) => this.cancelMany(req, res));

    }


    /// <summary>
    /// Resolves the user ID exclusively from the bearer token or sends an HTTP
    /// authorization error when the token is missing, invalid or expired.
    /// </summary>
    private async authorizeTradeRequest(
        req: Request,
        res: Response
    ): Promise<string | undefined> {
        const authorization = req.headers.authorization;

        if (!authorization || !authorization.startsWith("Bearer ")) {
            res.status(401).json({ message: "Authorization required" });
            return undefined;
        }

        const token = authorization.substring("Bearer ".length);

        if (!token.trim()) {
            res.status(401).json({ message: "Invalid or expired token" });
            return undefined;
        }

        try {
            const result = await this._traderDataService.validateToken(token);

            if (!result.valid || !result.userId) {
                res.status(401).json({ message: "Invalid or expired token" });
                return undefined;
            }

            return result.userId;
        } catch (err) {
            res.status(503).json({ message: "User Service unavailable" });
            return undefined;
        }
    }

    private getTradePagination(req: Request): TradePage | undefined {
        const pageNumberQuery = req.query.pageNumber;
        const pageSizeQuery = req.query.pageSize;

        if ((pageNumberQuery !== undefined && typeof pageNumberQuery !== "string") ||
            (pageSizeQuery !== undefined && typeof pageSizeQuery !== "string")) {
            return undefined;
        }

        const pageNumber = pageNumberQuery === undefined
            ? TradePage.DefaultPageNumber : Number(pageNumberQuery);
        const pageSize = pageSizeQuery === undefined
            ? TradePage.DefaultPageSize : Number(pageSizeQuery);

        if (!TradePage.IsValidPagination(pageNumber, pageSize)) {
            return undefined;
        }

        const pagination = new TradePage(pageNumber, pageSize);
        return pagination;
    }

    private getTradeSort(req: Request): { sortBy: string; sortDir: "asc" | "desc" } | undefined {
        const sortByQuery = req.query.sortBy;
        const sortDirQuery = req.query.sortDir;

        if ((sortByQuery !== undefined && typeof sortByQuery !== "string") ||
            (sortDirQuery !== undefined && typeof sortDirQuery !== "string")) {
            return undefined;
        }

        const sortBy = sortByQuery === undefined || sortByQuery.trim() === ""
            ? "updatedAt"
            : sortByQuery.trim();
        const sortDirRaw = sortDirQuery === undefined || sortDirQuery.trim() === ""
            ? "desc"
            : sortDirQuery.trim().toLowerCase();

        if (!TradeManager.IsValidSortField(sortBy) || (sortDirRaw !== "asc" && sortDirRaw !== "desc")) {
            return undefined;
        }

        return { sortBy, sortDir: sortDirRaw };
    }

    public async getAllTrades(req: Request, res: Response): Promise<void> {
        try {
            const authorizedUserId = await this.authorizeTradeRequest(req, res);
            if (!authorizedUserId) {
                return;
            }

            const pagination = this.getTradePagination(req);
            if (!pagination) {
                res.status(400).json({ message: "Invalid pageNumber or pageSize" });
                return;
            }

            const sort = this.getTradeSort(req);
            if (!sort) {
                res.status(400).json({ message: "Invalid sortBy or sortDir" });
                return;
            }

            const trader = req.query.trader ?? "";
            const status = req.query.status ?? "";
            const side = req.query.side ?? "";
            if (typeof trader !== "string" || typeof status !== "string" || typeof side !== "string") {
                res.status(400).json({ message: "Invalid trader, status or side" });
                return;
            }

            const trades = await this._traderDataService.getTradesByUser(
                trader, status, side, pagination.pageNumber, pagination.pageSize, sort.sortBy, sort.sortDir
            );
            res.json(trades);
        } catch (err) {
            this._logManager.error("TraderController.getAllTrades :" + err);
            res.status(500).json({ message: "Failed to fetch trades" });
        }
    }

    public async getTradesByUser(req: Request, res: Response): Promise<void> {
        try {
            const authorizedUserId = await this.authorizeTradeRequest(req, res);
            if (!authorizedUserId) {
                return;
            }

            const pagination = this.getTradePagination(req);
            if (!pagination) {
                res.status(400).json({ message: "Invalid pageNumber or pageSize" });
                return;
            }

            const sort = this.getTradeSort(req);
            if (!sort) {
                res.status(400).json({ message: "Invalid sortBy or sortDir" });
                return;
            }

            const status = req.query.status ?? "";
            const side = req.query.side ?? "";
            if (typeof status !== "string" || typeof side !== "string") {
                res.status(400).json({ message: "Invalid status or side" });
                return;
            }

            const trades = await this._traderDataService.getTradesByUser(
                authorizedUserId, status, side, pagination.pageNumber, pagination.pageSize, sort.sortBy, sort.sortDir
            );
            res.json(trades);
        } catch (err) {
            this._logManager.error("TraderController.getTradesByUser :" + err);
            res.status(500).json({ message: "Failed to fetch trades" });
        }
    }

    public async getTradeById(req: Request, res: Response): Promise<void> {
        try {
            const authorizedUserId = await this.authorizeTradeRequest(req, res);
            if (!authorizedUserId) {
                return;
            }

            const id = req.params.id;
            if (typeof id !== "string" || !id.trim()) {
                res.status(400).json({ message: "id is required" });
                return;
            }

            const pagination = this.getTradePagination(req);
            if (!pagination) {
                res.status(400).json({ message: "Invalid pageNumber or pageSize" });
                return;
            }

            const tradePage = await this._traderDataService.getTradeById(
                authorizedUserId, id, pagination.pageNumber, pagination.pageSize
            );
            if (tradePage.totalItems === 0) {
                res.status(404).json({ ...tradePage, message: "Trade not found" });
                return;
            }

            res.json(tradePage);
        } catch (err) {
            this._logManager.error("TraderController.getTradeById :" + err);
            res.status(500).json({ message: "Failed to fetch trade" });
        }
    }

    public async addTrade(req: Request, res: Response): Promise<void> {
        try {
            const authorizedUserId = await this.authorizeTradeRequest(req, res);
            if (!authorizedUserId) {
                return;
            }

            const trade = req.body as Trade;
            if (!trade) {
                res.status(400).json({ message: "Trade payload is required" });
                return;
            }

            const created = await this._traderDataService.addTrade(authorizedUserId, trade);
            if (!created) {
                res.status(400).json({ message: "Failed to create trade" });
                return;
            }

            res.status(201).json(created);
        } catch (err) {
            this._logManager.error("TraderController.addTrade :" + err);
            res.status(500).json({ message: "Failed to create trade" });
        }
    }

    public async updateTrade(req: Request, res: Response): Promise<void> {
        try {
            const authorizedUserId = await this.authorizeTradeRequest(req, res);
            if (!authorizedUserId) {
                return;
            }

            const id = req.params.id;
            const trade = req.body as Trade;
            if (typeof id !== "string" || !id.trim() || !trade) {
                res.status(400).json({ message: "id and trade payload are required" });
                return;
            }

            const updated = await this._traderDataService.updateTrade(authorizedUserId, id, trade);
            if (!updated) {
                res.status(404).json({ message: "Trade not found or not updated" });
                return;
            }

            res.json({ success: true });
        } catch (err) {
            this._logManager.error("TraderController.updateTrade :" + err);
            res.status(500).json({ message: "Failed to update trade" });
        }
    }

    public async cancelTrade(req: Request, res: Response): Promise<void> {
        try {
            const authorizedUserId = await this.authorizeTradeRequest(req, res);
            if (!authorizedUserId) {
                return;
            }

            const id = req.params.id;
            if (typeof id !== "string" || !id.trim()) {
                res.status(400).json({ message: "id is required" });
                return;
            }

            const cancelled = await this._traderDataService.cancelTrade(authorizedUserId, id);
            if (!cancelled) {
                res.status(404).json({ message: "Active trade not found" });
                return;
            }

            res.json({ success: true });
        } catch (err) {
            this._logManager.error("TraderController.cancelTrade :" + err);
            res.status(500).json({ message: "Failed to cancel trade" });
        }
    }

    public async cancelMany(req: Request, res: Response): Promise<void> {
        try {
            const authorizedUserId = await this.authorizeTradeRequest(req, res);
            if (!authorizedUserId) {
                return;
            }

            const ids: string[] = req.body?.ids;
            if (!Array.isArray(ids) || ids.length === 0) {
                res.status(400).json({ message: "A non-empty ids array is required" });
                return;
            }

            const modifiedCount = await this._traderDataService.cancelMany(authorizedUserId, ids);
            res.json({ cancelledCount: modifiedCount });
        } catch (err) {
            this._logManager.error("TraderController.cancelMany :" + err);
            res.status(500).json({ message: "Failed to cancel trades" });
        }
    }

}
