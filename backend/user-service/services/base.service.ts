import {LogManager} from "../../backend-shared/log.manager";
import {SocketManager} from "../../backend-shared/socket.manager";
import {TradeManager} from "../../../database/trader-service/trade-manager";

export class BaseService {

    protected _tradeManager: TradeManager;
    protected _socketManager:SocketManager;
    public _logManager:LogManager;

    constructor(logManager:LogManager,socketManager:SocketManager,_tradeManager:TradeManager) {
        this._logManager=logManager;
        this._tradeManager = _tradeManager;
        this._socketManager=socketManager;

    }

}
