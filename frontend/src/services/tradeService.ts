import { Trade, TradeFilter, TradeInput, TradePage } from "../models/trade";
import { traderApiRequest } from "./apiTradeServiceClient.ts";

export interface ITradeService {
  getTrades(token: string, filter: TradeFilter): Promise<TradePage>;
  getMyTradesCount(token: string): Promise<number>;
  createTrade(token: string, input: TradeInput): Promise<Trade>;
  amendTrade(token: string, id: string, input: TradeInput): Promise<void>;
  cancelTrade(token: string, id: string): Promise<void>;
  cancelManyTrades(token: string, ids: string[]): Promise<number>;
}

/**
 * Handles all trade CRUD and cancellation calls against trader-service.
 */
export const tradeService: ITradeService = {
  async getTrades(token: string, filter: TradeFilter): Promise<TradePage> {
    const params = new URLSearchParams({
      pageNumber: String(filter.pageNumber),
      pageSize: String(filter.pageSize),
    });

    if (filter.trader) params.set("trader", filter.trader);
    if (filter.status) params.set("status", filter.status);
    if (filter.side) params.set("side", filter.side);
    if (filter.sortBy) params.set("sortBy", filter.sortBy);
    if (filter.sortDir) params.set("sortDir", filter.sortDir);

    return traderApiRequest<TradePage>(
      `/trades/all?${params.toString()}`,
      { method: "GET" },
      token
    );
  },

  async getMyTradesCount(token: string): Promise<number> {
    const page = await traderApiRequest<TradePage>(
      "/trades/trader?pageNumber=1&pageSize=1",
      { method: "GET" },
      token
    );
    return page.totalItems;
  },

  async createTrade(token: string, input: TradeInput): Promise<Trade> {
    return traderApiRequest<Trade>(
      "/trades",
      {
        method: "POST",
        body: JSON.stringify({ ...input, status: "ACTIVE" }),
      },
      token
    );
  },

  async amendTrade(token: string, id: string, input: TradeInput): Promise<void> {
    await traderApiRequest<{ success: boolean }>(
      `/trades/${encodeURIComponent(id)}`,
      {
        method: "PUT",
        body: JSON.stringify(input),
      },
      token
    );
  },

  async cancelTrade(token: string, id: string): Promise<void> {
    await traderApiRequest<{ success: boolean }>(
      `/trades/${encodeURIComponent(id)}/cancel`,
      { method: "PATCH" },
      token
    );
  },

  async cancelManyTrades(token: string, ids: string[]): Promise<number> {
    const result = await traderApiRequest<{ cancelledCount: number }>(
      "/trades/trader/cancel-many",
      {
        method: "PATCH",
        body: JSON.stringify({ ids }),
      },
      token
    );
    return result.cancelledCount;
  },
};
