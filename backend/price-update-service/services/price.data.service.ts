import {LogManager} from "../../backend-shared/log.manager";
import {SocketManager} from "../../backend-shared/socket.manager";
import {MongoDBManager} from "../../backend-shared/mongodb.manager";
import {Price} from "../../backend-models/price.model";
import {PriceServiceBase} from "./price.service.base";
import {NumberLibrary} from "../../backend-common/numeric.library";
import {RoomConstants} from "../../backend-common/room.constants";

export class PriceDataService extends PriceServiceBase{




    constructor(logManager:LogManager,socketManager:SocketManager,dbManager:MongoDBManager) {
        super(logManager, socketManager, dbManager);

    }


    private _aaplOpeningPrice=NumberLibrary.Randomize(200,300);
    private _msftOpeningPrice=NumberLibrary.Randomize(500,600);
    private _nvdaOpeningPrice=NumberLibrary.Randomize(100,200);
    private _tslaOpeningPrice=NumberLibrary.Randomize(300,400);


    private _aaplPrice=NumberLibrary.Randomize(200,300);
    private _msftPrice=NumberLibrary.Randomize(500,600);
    private _nvdaPrice=NumberLibrary.Randomize(100,200);
    private _tslaPrice=NumberLibrary.Randomize(300,400);

    public async startPriceUpdates():Promise<void> {

        const interval: number = Number(process.env.PRICE_UPDATE_INTERVAL_MS) || 2000;
        // generate initial price


        let priceApple:Price={
            symbol: "AAPL",
            price:this._aaplOpeningPrice,
            openingPrice:this._aaplOpeningPrice,
            previousPrice:this._aaplOpeningPrice,
            priceType:"NEW"
        }

        let priceMsft:Price={
            symbol: "MSFT",
            price:this._msftOpeningPrice,
            openingPrice:this._msftOpeningPrice,
            previousPrice:this._msftOpeningPrice,
            priceType:"NEW"
        }

        let priceNvda:Price={
            symbol: "NVDA",
            price:this._nvdaOpeningPrice,
            openingPrice:this._nvdaOpeningPrice,
            previousPrice:this._nvdaOpeningPrice,
            priceType:"NEW"
        }

        let priceTsla:Price={
            symbol: "TSLA",
            price:this._tslaOpeningPrice,
            openingPrice:this._tslaOpeningPrice,
            previousPrice:this._tslaOpeningPrice,
            priceType:"NEW"
        }

        this.publishPrice(priceApple);
        this.publishPrice(priceMsft);
        this.publishPrice(priceNvda);
        this.publishPrice(priceTsla);



        setInterval(async () => {
            this.updatePrices();
        }, interval);
    }

    private  updatePrices() {

        let prevAaplPrice=this._aaplPrice;
        let prevMsftPrice=this._msftPrice;
        let prevNvdaPrice=this._nvdaPrice;
        let prevTslaPrice=this._tslaPrice;


        this._aaplPrice = this.getNextPrice(this._aaplPrice);
        this._msftPrice =this.getNextPrice(this._msftPrice);
        this._nvdaPrice =this.getNextPrice(this._nvdaPrice);
        this._tslaPrice = this.getNextPrice(this._tslaPrice);

        let priceApple: Price = {
            symbol: "AAPL",
            price: this._aaplPrice,
            openingPrice: this._aaplOpeningPrice,
            previousPrice: prevAaplPrice,
            priceType: "UPDATE"
        }

        let priceMsft: Price = {
            symbol: "MSFT",
            price: this._msftPrice,
            openingPrice: this._msftOpeningPrice,
            previousPrice: prevMsftPrice,
            priceType: "UPDATE"
        }

        let priceNvda: Price = {
            symbol: "NVDA",
            price: this._nvdaPrice,
            openingPrice: this._nvdaOpeningPrice,
            previousPrice: prevNvdaPrice,
            priceType: "UPDATE"
        }

        let priceTsla: Price = {
            symbol: "TSLA",
            price: this._tslaPrice,
            openingPrice: this._tslaOpeningPrice,
            previousPrice: prevTslaPrice,
            priceType: "UPDATE"
        }

        this.publishPrice(priceApple);
        this.publishPrice(priceMsft);
        this.publishPrice(priceNvda);
        this.publishPrice(priceTsla);

    }

    private publishPrice(price: Price): void {
        this._socketManager.publish<Price>(RoomConstants.PRICES, price.priceType, price);
        this._logManager.info(
            "Published price: room=" + RoomConstants.PRICES +
            ", event=" + price.priceType +
            ", symbol=" + price.symbol +
            ", price=" + price.price +
            ", previousPrice=" + price.previousPrice +
            ", openingPrice=" + price.openingPrice,
            "PriceDataService.publishPrice"
        );
    }

    private getNextPrice(price: number) {
        const next = Math.max(1, Math.round(price * 100) + Math.floor(Math.random() * 41) - 20) / 100;
        return next;
    }

}