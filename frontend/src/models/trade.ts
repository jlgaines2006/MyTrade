import type { Trade } from "../../../backend/backend-models/trade.model";
import type { TradePage } from "../../../backend/backend-models/trade-page.model";

export type { Trade, TradePage };

export type TradeSide = Trade["side"];
export type TradeStatus = Trade["status"];

export type TradeSortKey =
  | "symbol"
  | "trader"
  | "side"
  | "quantity"
  | "price"
  | "total"
  | "book"
  | "counterParty"
  | "status"
  | "updatedAt";

export type SortDirection = "asc" | "desc";

export type TradeInput = Pick<
  Trade,
  "symbol" | "side" | "quantity" | "price" | "book" | "counterParty"
> &
  Partial<Pick<Trade, "status" | "tradeTimestamp">>;

export interface TradeFilter {
  trader: string;
  status: "" | TradeStatus;
  side: "" | TradeSide;
  pageNumber: number;
  pageSize: number;
  sortBy: TradeSortKey;
  sortDir: SortDirection;
}

/**
 * Safely converts a Trade's _id (ObjectId on backend, string over JSON) to a string.
 */
export function getTradeId(trade: Trade): string {
  return trade._id ? String(trade._id) : "";
}
