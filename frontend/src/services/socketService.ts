import { io, Socket } from "socket.io-client";
import { Price } from "../models/price";
import { Trade } from "../models/trade";

export type TradeSocketEventType = "CREATE" | "UPDATE" | "CANCEL";

export interface TradeSocketHandlers {
  onTradeEvent: (eventType: TradeSocketEventType, trade: Trade) => void;
  onStatusChange: (connected: boolean) => void;
}

export interface PriceSocketHandlers {
  onPriceUpdate: (price: Price) => void;
  onStatusChange: (connected: boolean) => void;
}

const TRADER_SOCKET_URL =
  import.meta.env.VITE_TRADER_SOCKET_URL || "http://localhost:8081";
const PRICE_SOCKET_URL =
  import.meta.env.VITE_PRICE_SOCKET_URL || "http://localhost:8080";

/**
 * Connects to the root Socket.IO namespace for the given service URL.
 * Using `.origin` prevents URL paths (like `/v1`) from being treated as namespaces.
 */
function createSocket(url: string): Socket {
  const origin = new URL(url).origin;
  return io(origin, { forceNew: true });
}

/**
 * Connects to trader-service Socket.IO and joins the authenticated TradesRoom.
 * Returns a cleanup function that leaves the room and closes the connection.
 */
export function connectTradeSocket(
  token: string,
  handlers: TradeSocketHandlers
): () => void {
  const socket = createSocket(TRADER_SOCKET_URL);

  socket.on("connect", () => {
    handlers.onStatusChange(true);
    socket.emit("join", "TradesRoom", token);
  });

  socket.on("connect_error", (err) => {
    console.error("Trade socket error:", err.message);
    handlers.onStatusChange(false);
  });

  socket.on("disconnect", () => {
    handlers.onStatusChange(false);
  });

  socket.on("CREATE", (trade: Trade) => handlers.onTradeEvent("CREATE", trade));
  socket.on("UPDATE", (trade: Trade) => handlers.onTradeEvent("UPDATE", trade));
  socket.on("CANCEL", (trade: Trade) => handlers.onTradeEvent("CANCEL", trade));

  return () => {
    socket.emit("leave", "TradesRoom");
    socket.disconnect();
  };
}

/**
 * Connects to price-update-service Socket.IO and joins PricesRoom.
 * Returns a cleanup function that leaves the room and closes the connection.
 */
export function connectPriceSocket(handlers: PriceSocketHandlers): () => void {
  const socket = createSocket(PRICE_SOCKET_URL);

  socket.on("connect", () => {
    handlers.onStatusChange(true);
    socket.emit("join", "PricesRoom");
  });

  socket.on("connect_error", (err) => {
    console.error("Price socket error:", err.message);
    handlers.onStatusChange(false);
  });

  socket.on("disconnect", () => {
    handlers.onStatusChange(false);
  });

  socket.on("NEW", (price: Price) => handlers.onPriceUpdate(price));
  socket.on("UPDATE", (price: Price) => handlers.onPriceUpdate(price));

  return () => {
    socket.emit("leave", "PricesRoom");
    socket.disconnect();
  };
}
