import { Trade } from "./trade.model";

/// <summary>
/// Contains one page of trades and the pagination information for the matching records.
/// </summary>
export class TradePage {

    public static readonly DefaultPageNumber = 1;
    public static readonly DefaultPageSize = 50;

    public trades: Trade[] = [];
    public totalItems: number = 0;
    public totalPages: number = 0;
    public pageNumber: number;
    public pageSize: number;

    /// <summary>
    /// Initializes an empty trade page for the requested page number and size.
    /// </summary>
    constructor(
        pageNumber: number = TradePage.DefaultPageNumber,
        pageSize: number = TradePage.DefaultPageSize
    ) {
        this.pageNumber = pageNumber;
        this.pageSize = pageSize;
    }

    /// <summary>
    /// Checks that the page number, size and database offset are valid integers.
    /// </summary>
    public static IsValidPagination(pageNumber: number, pageSize: number): boolean {
        const valid = Number.isSafeInteger(pageNumber) && pageNumber > 0 &&
            Number.isSafeInteger(pageSize) && pageSize > 0 &&
            Number.isSafeInteger((pageNumber - 1) * pageSize);

        return valid;
    }
}
