import { ObjectId } from "mongodb";

export class Trade {
    public _id?: ObjectId;
    public symbol: string = "";
    public side: "BUY" | "SELL" = "BUY";
    public quantity: number = 0;
    public price: number = 0;
    public trader: string = "";
    public book:string="";
    public counterParty:string="";
    public tradeTimestamp: string = "";
    public status: "ACTIVE" | "CANCELLED" = "ACTIVE";
    public updatedAt: string = "";
}
