export class Trade {
    public id: string = "";
    public symbol: string = "";
    public quantity: number = 0;
    public price: number = 0;
    public side: "BUY" | "SELL" = "BUY";
    public trader: string = "";
    public tradeDate: string = "";
    public status: "ACTIVE" | "CANCELLED" = "ACTIVE";
    public updatedAt: string = "";
}
