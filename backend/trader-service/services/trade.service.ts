import {LogManager} from "../../backend-shared/log.manager";
import {SocketManager} from "../../backend-shared/socket.manager";
import {MongoDBManager} from "../../backend-shared/mongodb.manager";
import {Trade} from "../../backend-models/trade.model";
import {TradeBaseService} from "./trade.base.service";

export class TradeService extends TradeBaseService{


    constructor(logManager:LogManager,socketManager:SocketManager,dbManager:MongoDBManager) {
        super(logManager, socketManager, dbManager);

    }


    public async seedTrades():Promise<void> {
        let db=this._dbManager.getDb("Trade");
        let tradesCollection=db.collection<Trade>("Trades");
        let doc=await tradesCollection.findOne({}, { projection: { _id: 1 } });
        let hasRecords=doc!=null;
        if(!hasRecords){
            this._logManager.info("No records found in Trades collection. Will seed data","PriceTradeService");

        }
    }

}