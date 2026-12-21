import { LogManager } from "../../backend-shared/log.manager";
import { SocketManager } from "../../backend-shared/socket.manager";
import { MongoDBManager } from "../../backend-shared/mongodb.manager";
import { Price } from "../../backend-models/price.model";
import { PriceServiceBase } from "./price.service.base";
import { NumberLibrary } from "../../backend-common/numeric.library";
import { RoomConstants } from "../../backend-common/room.constants";

export class PriceDataService extends PriceServiceBase {
    constructor(logManager: LogManager, socketManager: SocketManager) {
        super(logManager, socketManager);
    }

    private _aaplOpeningPrice = NumberLibrary.Randomize(200, 300);
    private _msftOpeningPrice = NumberLibrary.Randomize(500, 600);
    private _nvdaOpeningPrice = NumberLibrary.Randomize(100, 200);
    private _tslaOpeningPrice = NumberLibrary.Randomize(300, 400);

    private _aaplPrice = this._aaplOpeningPrice;
    private _msftPrice = this._msftOpeningPrice;
    private _nvdaPrice = this._nvdaOpeningPrice;
    private _tslaPrice = this._tslaOpeningPrice;

    private _aaplSavedPrice!:Price;
    private _msftSavedPrice!:Price;
    private _nvdaSavedPrice!:Price;
    private _tslaSavedPrice!:Price;

    public async sendSavedPrices():Promise<void> {
        this.publishPrice(this._aaplSavedPrice);
        this.publishPrice(this._msftSavedPrice);
        this.publishPrice(this._nvdaSavedPrice);
        this.publishPrice(this._tslaSavedPrice);
    }

    public async startPriceUpdates(): Promise<void> {
        const interval: number = Number(process.env.PRICE_UPDATE_INTERVAL_MS) || 2000;

        const priceApple: Price = {
            symbol: "AAPL",
            price: this._aaplOpeningPrice,
            openingPrice: this._aaplOpeningPrice,
            previousPrice: this._aaplOpeningPrice,
            percentDifference: 0,
            priceType: "NEW"
        };

        const priceMsft: Price = {
            symbol: "MSFT",
            price: this._msftOpeningPrice,
            openingPrice: this._msftOpeningPrice,
            previousPrice: this._msftOpeningPrice,
            percentDifference: 0,
            priceType: "NEW"
        };

        const priceNvda: Price = {
            symbol: "NVDA",
            price: this._nvdaOpeningPrice,
            openingPrice: this._nvdaOpeningPrice,
            previousPrice: this._nvdaOpeningPrice,
            percentDifference: 0,
            priceType: "NEW"
        };

        const priceTsla: Price = {
            symbol: "TSLA",
            price: this._tslaOpeningPrice,
            openingPrice: this._tslaOpeningPrice,
            previousPrice: this._tslaOpeningPrice,
            percentDifference: 0,
            priceType: "NEW"
        };

        this.publishPrice(priceApple);
        this.publishPrice(priceMsft);
        this.publishPrice(priceNvda);
        this.publishPrice(priceTsla);

        setInterval(() => {
            this.updatePrices();
        }, interval);
    }

    private updatePrices(): void {
        const prevAaplPrice = this._aaplPrice;
        const prevMsftPrice = this._msftPrice;
        const prevNvdaPrice = this._nvdaPrice;
        const prevTslaPrice = this._tslaPrice;

        this._aaplPrice = this.getNextPrice(this._aaplPrice);
        this._msftPrice = this.getNextPrice(this._msftPrice);
        this._nvdaPrice = this.getNextPrice(this._nvdaPrice);
        this._tslaPrice = this.getNextPrice(this._tslaPrice);

        const priceApple: Price = {
            symbol: "AAPL",
            price: this._aaplPrice,
            openingPrice: this._aaplOpeningPrice,
            previousPrice: prevAaplPrice,
            percentDifference: this.calculatePercentDifference(this._aaplPrice, prevAaplPrice),
            priceType: "UPDATE"
        };
        this._aaplSavedPrice = priceApple;

        const priceMsft: Price = {
            symbol: "MSFT",
            price: this._msftPrice,
            openingPrice: this._msftOpeningPrice,
            previousPrice: prevMsftPrice,
            percentDifference: this.calculatePercentDifference(this._msftPrice, prevMsftPrice),
            priceType: "UPDATE"
        };

        this._msftSavedPrice = priceMsft;

        const priceNvda: Price = {
            symbol: "NVDA",
            price: this._nvdaPrice,
            openingPrice: this._nvdaOpeningPrice,
            previousPrice: prevNvdaPrice,
            percentDifference: this.calculatePercentDifference(this._nvdaPrice, prevNvdaPrice),
            priceType: "UPDATE"
        };

        this._nvdaSavedPrice = priceNvda;

        const priceTsla: Price = {
            symbol: "TSLA",
            price: this._tslaPrice,
            openingPrice: this._tslaOpeningPrice,
            previousPrice: prevTslaPrice,
            percentDifference: this.calculatePercentDifference(this._tslaPrice, prevTslaPrice),
            priceType: "UPDATE"
        };

        this._tslaSavedPrice = priceTsla;

        this.publishPrice(priceApple);
        this.publishPrice(priceMsft);
        this.publishPrice(priceNvda);
        this.publishPrice(priceTsla);
    }

    private calculatePercentDifference(currentPrice: number, previousPrice: number): number {
        if (previousPrice === 0) {
            return 0;
        }
        return (currentPrice - previousPrice) / previousPrice;
    }

    private publishPrice(price: Price): void {
        this._socketManager.publish<Price>(RoomConstants.PRICES, price.priceType, price);
        this._logManager.info(
            "Published price: room=" + RoomConstants.PRICES +
            ", event=" + price.priceType +
            ", symbol=" + price.symbol +
            ", price=" + price.price +
            ", previousPrice=" + price.previousPrice +
            ", openingPrice=" + price.openingPrice +
            ", percentDifference=" + price.percentDifference,
            "PriceDataService.publishPrice"
        );
    }

    private getNextPrice(price: number): number {
        const next = Math.max(1, Math.round(price * 100) + Math.floor(Math.random() * 41) - 20) / 100;
        return next;
    }

    public onRoomJoined(socket: any, room: string): void {
        if (room === "prices") {
            // emit current prices directly to the joining client
            this.publishPrice(this._aaplSavedPrice);
            this.publishPrice(this._msftSavedPrice);
            this.publishPrice(this._nvdaSavedPrice);
            this.publishPrice(this._tslaSavedPrice);
        }
    }
}