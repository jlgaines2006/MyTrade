import {LogManager} from "../../backend-shared/log.manager";
import {SocketManager} from "../../backend-shared/socket.manager";
import {MongoDBManager} from "../../backend-shared/mongodb.manager";

export class PriceServiceBase {

    protected _socketManager:SocketManager;
    protected _logManager:LogManager;

    constructor(logManager:LogManager,socketManager:SocketManager) {
        this._logManager=logManager;
        this._socketManager=socketManager;

    }
}