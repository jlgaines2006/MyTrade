export class RoomConstants {
    public static TRADES: string = "TradesRoom";
    public static PRICES: string = "PricesRoom";

    /// <summary>
    /// Returns the private trade room name for the authenticated user.
    /// </summary>
    public static getTradeRoom(userId: string): string {
        const room = RoomConstants.TRADES + ":" + userId.trim().toLowerCase();

        return room;
    }

}
