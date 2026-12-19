import { Application, Router, Request, Response } from "express";
import { ControllerLoader } from "../../backend-shared/http.manager";

// Example controller factory
function getFullTrades(): Router {
    const router = Router();

    router.get("/", (_req: Request, res: Response) => {
        res.json([{ id: 1, name: "Ada Lovelace" }]);
    });

    return router;
}




// Concrete method matching ControllerLoader
export const registerControllers: ControllerLoader = (app: Application) => {
    app.use("/v1/api/trades", getFullTrades());
    // app.use("/api/orders", createOrderRouter());
};