import { Price } from "../backend-models/price.model"
import { MongoDBManager } from "../backend-shared/mongodb.manager";
import { Trade } from "../backend-models/trade.model";
import {LogManager} from "../backend-shared/log.manager";

export class TradeManager {

    _mongoDbManager?: MongoDBManager;


    constructor(logManager:LogManager) {
        this._mongoDbManager = MongoDBManager.getInstance(logManager,true);
    }

}