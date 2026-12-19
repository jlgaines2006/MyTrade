export class Price {
    public symbol: string = "";
    public price: number = 0;
    public openingPrice:number=0;
    public previousPrice:number=0;
    public percentDifference:number=0;
    public priceType: "UPDATE" | "NEW" = "NEW";
}
