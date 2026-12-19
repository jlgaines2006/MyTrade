import {PriceServiceBase} from "../services/price.service.base";
import {LogManager} from "../../backend-shared/log.manager";
import {SocketManager} from "../../backend-shared/socket.manager";
import {MongoDBManager} from "../../backend-shared/MongoDBManager";
import {Trade} from "../../backend-models/trade.model";


export class SeedersService extends PriceServiceBase{
    constructor(logManager:LogManager,socketManager:SocketManager,dbManager:MongoDBManager) {
        super(logManager, socketManager, dbManager);
    }

    public async seedTrades():Promise<void>{
        return new Promise((resolve,reject)=>{
            this._dbManager



        })
    }

    public async seedPrices():Promise<void>{
        return new Promise((resolve,reject)=>{



        })
    }


}