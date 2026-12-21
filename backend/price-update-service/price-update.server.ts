import { PriceDataService } from './services/price.data.service';
import { LogManager } from '../backend-shared/log.manager';
import { SocketManager } from '../backend-shared/socket.manager';
import {HttpManager} from '../backend-shared/http.manager';
import pjson from "./package.json";


let priceLogManager= LogManager.getInstance(
    process.env.LOGMANAGER_LEVEL??"info",
    process.env.LOGMANAGER_INCLUDECONSOLE==="true"
);

let httpManager=HttpManager.getInstance();

let socketManager=SocketManager.getInstance(httpManager.Http,httpManager.Server,priceLogManager);


socketManager.listen((socket, room) => {
    priceDataService.onRoomJoined(socket, room);
});
httpManager.listen();

priceLogManager.info("==============================================================");
priceLogManager.info("[PriceUpdate Service] Starting PriceUpdate Service version "+ pjson.version);
priceLogManager.info("==============================================================");
priceLogManager.info("[PriceUpdate Server] Starting...", "PriceUpdate");

let priceDataService=new PriceDataService(priceLogManager,socketManager);

priceDataService.startPriceUpdates().then(()=>{
    priceLogManager.info("[PriceUpdate Server] Started PriceUpdate Service", "PriceUpdate");
});

