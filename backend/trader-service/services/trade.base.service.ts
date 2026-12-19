import {LogManager} from "../../backend-shared/log.manager";
import {SocketManager} from "../../backend-shared/socket.manager";
import {MongoDBManager} from "../../backend-shared/mongodb.manager";

export class TradeBaseService {

    protected _dbManager: MongoDBManager;
    protected _socketManager:SocketManager;
    protected _logManager:LogManager;

    constructor(logManager:LogManager,socketManager:SocketManager,dbManager:MongoDBManager) {
        this._logManager=logManager;
        this._dbManager = dbManager;
        this._socketManager=socketManager;

    }






}