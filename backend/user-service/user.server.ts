import { LogManager } from '../backend-shared/log.manager';
import { SocketManager } from '../backend-shared/socket.manager';
import { HttpManager } from '../backend-shared/http.manager';
import { CryptoManager } from '../backend-shared/crypto.manager';
import { MongoDBManager } from '../../database/database-shared/mongodb.manager';
import { TradeManager } from '../../database/trader-service/trade-manager';
import { UserManager } from '../../database/trader-service/user-manager';
import { UserController } from './controllers/user.controller';
import { TokenDataService } from './services/token-data.service';
import { RoomConstants } from '../backend-common/room.constants';
import pjson from "./package.json";
import {errorHandler} from "../backend-shared/handlers/error.handler";


let traderLogManager = LogManager.getInstance(
    process.env.LOGMANAGER_LEVEL ?? "info",
    process.env.LOGMANAGER_INCLUDECONSOLE === "true"
);

traderLogManager.info("==============================================================");
traderLogManager.info("[Trader Service] Starting User Service version " + pjson.version);
traderLogManager.info("==============================================================");

const cryptoKey = process.env.ENCRYPTION_KEY;
const cryptoIv = process.env.ENCRYPTION_IV;

if (!cryptoKey || Buffer.byteLength(cryptoKey, "utf8") !== 16 ||
    !cryptoIv || Buffer.byteLength(cryptoIv, "utf8") !== 16) {
    throw new Error("Valid CRYPTO_KEY and CRYPTO_IV values are required.");
}

let httpManager = HttpManager.getInstance();

let socketManager = SocketManager.getInstance(
    httpManager.Http,
    httpManager.Server,
    traderLogManager
);

let cryptoManager = new CryptoManager(
    cryptoKey,
    cryptoIv
);

let mongoDbManager = MongoDBManager.getInstance(traderLogManager, true);

let tradeManager = new TradeManager(traderLogManager);
let userManager = new UserManager(traderLogManager, cryptoManager);
let tokenDataService = TokenDataService.getInstance(
    traderLogManager, socketManager, tradeManager
);

let userController = new UserController(
    traderLogManager,
    socketManager,
    tradeManager,
    userManager
);



mongoDbManager.connect()
    .then(() => {


        httpManager.listen("UserService", (app) => {
            app.use(userController.router);
            app.use(errorHandler);
        });

        httpManager.Server.once("listening", () => {
            traderLogManager.info(
                "[User Server] Started User Service",
                "UserService"
            );
        });
    })
    .catch(() => {
        traderLogManager.error(
            "[User Server] Failed to start User Service",
            "UserService"
        );

        process.exitCode = 1;
    });
