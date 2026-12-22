import { useCallback, useEffect, useRef, useState } from "react";
import { Header } from "../components/Header";
import { PriceTicker } from "../components/PriceTicker";
import { TradeFormModal } from "../components/TradeFormModal";
import { TradeSummary } from "../components/TradeSummary";
import { TradeTable } from "../components/TradeTable";
import { Price } from "../models/price";
import { getTradeId, Trade, TradeFilter, TradeInput } from "../models/trade";
import { UserProfile } from "../models/user";
import { ApiError } from "../services/apiTradeServiceClient.ts";
import {
  connectPriceSocket,
  connectTradeSocket,
  TradeSocketEventType,
} from "../services/socketService";
import { ITradeService } from "../services/tradeService";

interface BlotterPageProps {
  token: string;
  user: UserProfile | null;
  tradeService: ITradeService;
  onLogout: () => void;
}

const DEFAULT_FILTER: TradeFilter = {
  trader: "",
  status: "",
  side: "",
  pageNumber: 1,
  pageSize: 20,
  sortBy: "updatedAt",
  sortDir: "desc",
};

/**
 * Main MyTrade workspace: composes live prices, KPI summary, trade table,
 * modal form, and Socket.IO real-time subscriptions.
 */
export function BlotterPage({
  token,
  user,
  tradeService,
  onLogout,
}: BlotterPageProps) {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [myTradesCount, setMyTradesCount] = useState(0);
  const [traderOptions, setTraderOptions] = useState<string[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [filter, setFilter] = useState<TradeFilter>(DEFAULT_FILTER);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTrade, setEditingTrade] = useState<Trade | null>(null);

  const [livePrices, setLivePrices] = useState<Record<string, Price>>({});
  const [tradesConnected, setTradesConnected] = useState(false);
  const [pricesConnected, setPricesConnected] = useState(false);

  const filterRef = useRef(filter);
  filterRef.current = filter;

  const currentUserEmailRef = useRef("");
  currentUserEmailRef.current = (user?.emailAddress ?? "").trim().toLowerCase();

  const mergeTraders = useCallback((emails: string[]) => {
    setTraderOptions((prev) => {
      const set = new Set(prev);
      for (const email of emails) {
        const clean = email.trim().toLowerCase();
        if (clean) set.add(clean);
      }
      return Array.from(set).sort();
    });
  }, []);

  useEffect(() => {
    if (user?.emailAddress) {
      mergeTraders([user.emailAddress]);
    }
  }, [user, mergeTraders]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 3000);
  }, []);

  const flashRow = useCallback((tradeId: string) => {
    setHighlightedId(tradeId);
    window.setTimeout(() => {
      setHighlightedId((current) => (current === tradeId ? null : current));
    }, 1500);
  }, []);

  const handleApiError = useCallback(
    (err: unknown, fallbackMessage: string) => {
      if (err instanceof ApiError && err.status === 401) {
        onLogout();
        return;
      }
      setError(err instanceof Error ? err.message : fallbackMessage);
    },
    [onLogout]
  );

  const loadTrades = useCallback(
    async (activeFilter: TradeFilter) => {
      setIsLoading(true);
      setError(null);
      try {
        const [page, myCount] = await Promise.all([
          tradeService.getTrades(token, activeFilter),
          tradeService.getMyTradesCount(token),
        ]);
        setTrades(page.trades);
        setTotalItems(page.totalItems);
        setMyTradesCount(myCount);
        setTotalPages(Math.max(1, page.totalPages));
        setSelectedIds([]);
        mergeTraders(page.trades.map((t) => t.trader));
      } catch (err) {
        handleApiError(err, "Failed to load trades");
      } finally {
        setIsLoading(false);
      }
    },
    [token, tradeService, handleApiError, mergeTraders]
  );

  // Fetch trades whenever filter or page changes
  useEffect(() => {
    loadTrades(filter);
  }, [filter, loadTrades]);

  // Subscribe to real-time trade events (CREATE, UPDATE, CANCEL)
  useEffect(() => {
    const disconnect = connectTradeSocket(token, {
      onStatusChange: setTradesConnected,
      onTradeEvent: (eventType: TradeSocketEventType, incoming: Trade) => {
        const incomingId = getTradeId(incoming);
        const currentFilter = filterRef.current;
        const matchesTrader =
          !currentFilter.trader ||
          incoming.trader.trim().toLowerCase() ===
            currentFilter.trader.trim().toLowerCase();
        const matchesStatus =
          !currentFilter.status || incoming.status === currentFilter.status;
        const matchesSide =
          !currentFilter.side || incoming.side === currentFilter.side;

        if (incoming.trader) {
          mergeTraders([incoming.trader]);
        }

        if (!matchesTrader || !matchesStatus || !matchesSide) {
          setTrades((prev) => prev.filter((t) => getTradeId(t) !== incomingId));
        } else {
          setTrades((prev) => {
            const withoutIncoming = prev.filter(
              (t) => getTradeId(t) !== incomingId
            );
            return [incoming, ...withoutIncoming].slice(
              0,
              currentFilter.pageSize
            );
          });
          flashRow(incomingId);
        }

        if (eventType === "CREATE") {
          if (matchesTrader && matchesStatus && matchesSide) {
            setTotalItems((count) => count + 1);
          }
          if (
            incoming.trader.trim().toLowerCase() === currentUserEmailRef.current
          ) {
            setMyTradesCount((count) => count + 1);
          }
          showToast(
            `Live trade: ${incoming.side} ${incoming.quantity} ${incoming.symbol}`
          );
        } else if (eventType === "CANCEL") {
          setSelectedIds((prev) => prev.filter((id) => id !== incomingId));
          showToast(`Trade cancelled: ${incoming.symbol}`);
        } else {
          showToast(`Trade amended: ${incoming.symbol}`);
        }
      },
    });

    return disconnect;
  }, [token, flashRow, showToast, mergeTraders]);

  // Subscribe to real-time market prices (PricesRoom)
  useEffect(() => {
    const disconnect = connectPriceSocket({
      onStatusChange: setPricesConnected,
      onPriceUpdate: (price: Price) => {
        setLivePrices((prev) => ({ ...prev, [price.symbol]: price }));
      },
    });

    return disconnect;
  }, []);

  function handleFilterChange(next: Partial<TradeFilter>) {
    setFilter((prev) => ({ ...prev, ...next }));
  }

  function handleToggleSelect(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleToggleSelectAll(checked: boolean) {
    if (!checked) {
      setSelectedIds([]);
      return;
    }
    const normalizedUser = (user?.emailAddress ?? "").trim().toLowerCase();
    setSelectedIds(
      trades
        .filter(
          (t) =>
            t.status === "ACTIVE" &&
            Boolean(normalizedUser) &&
            t.trader.trim().toLowerCase() === normalizedUser
        )
        .map((t) => getTradeId(t))
    );
  }

  function openCreateModal() {
    setEditingTrade(null);
    setIsModalOpen(true);
  }

  function openAmendModal(trade: Trade) {
    setEditingTrade(trade);
    setIsModalOpen(true);
  }

  async function handleSaveTrade(input: TradeInput) {
    if (editingTrade) {
      await tradeService.amendTrade(token, getTradeId(editingTrade), input);
      if (!tradesConnected) {
        await loadTrades(filter);
      }
    } else {
      await tradeService.createTrade(token, input);
      if (!tradesConnected) {
        await loadTrades(filter);
      }
    }
  }

  async function handleCancelTrade(trade: Trade) {
    const confirmed = window.confirm(
      `Cancel ${trade.side} ${trade.quantity} ${trade.symbol} @ $${trade.price.toFixed(
        2
      )}?`
    );
    if (!confirmed) return;

    try {
      await tradeService.cancelTrade(token, getTradeId(trade));
      if (!tradesConnected) {
        await loadTrades(filter);
      }
    } catch (err) {
      handleApiError(err, "Failed to cancel trade");
    }
  }

  async function handleCancelSelected() {
    if (selectedIds.length === 0) return;
    const confirmed = window.confirm(
      `Cancel ${selectedIds.length} selected trade(s)?`
    );
    if (!confirmed) return;

    try {
      const count = await tradeService.cancelManyTrades(token, selectedIds);
      setSelectedIds([]);
      showToast(`Cancelled ${count} trade(s)`);
      if (!tradesConnected) {
        await loadTrades(filter);
      }
    } catch (err) {
      handleApiError(err, "Failed to cancel selected trades");
    }
  }

  return (
    <div className="page-shell">
      <Header
        user={user}
        tradesConnected={tradesConnected}
        pricesConnected={pricesConnected}
        onLogout={onLogout}
      />

      <main className="main-content">
        {error && (
          <div className="alert-error">
            <span>{error}</span>
            <button
              type="button"
              className="link-button"
              onClick={() => setError(null)}
            >
              Dismiss
            </button>
          </div>
        )}

        <PriceTicker prices={livePrices} />

        <TradeSummary
          trades={trades}
          totalItems={totalItems}
          myTradesCount={myTradesCount}
        />

        <TradeTable
          trades={trades}
          currentUserEmail={user?.emailAddress ?? ""}
          traderOptions={traderOptions}
          totalItems={totalItems}
          totalPages={totalPages}
          filter={filter}
          selectedIds={selectedIds}
          highlightedId={highlightedId}
          isLoading={isLoading}
          onFilterChange={handleFilterChange}
          onToggleSelect={handleToggleSelect}
          onToggleSelectAll={handleToggleSelectAll}
          onCreateClick={openCreateModal}
          onAmendClick={openAmendModal}
          onCancelClick={handleCancelTrade}
          onCancelSelectedClick={handleCancelSelected}
        />
      </main>

      <TradeFormModal
        isOpen={isModalOpen}
        editingTrade={editingTrade}
        livePrices={livePrices}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSaveTrade}
      />

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
