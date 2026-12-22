import { useMemo, useState } from "react";
import {
  getTradeId,
  Trade,
  TradeFilter,
  TradeSide,
  TradeStatus,
} from "../models/trade";

type SortKey =
  | "symbol"
  | "trader"
  | "side"
  | "quantity"
  | "price"
  | "notional"
  | "book"
  | "counterParty"
  | "status"
  | "updatedAt";

type SortDirection = "asc" | "desc";

interface TradeTableProps {
  trades: Trade[];
  currentUserEmail: string;
  traderOptions: string[];
  totalItems: number;
  totalPages: number;
  filter: TradeFilter;
  selectedIds: string[];
  highlightedId: string | null;
  isLoading: boolean;
  onFilterChange: (next: Partial<TradeFilter>) => void;
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: (checked: boolean) => void;
  onCreateClick: () => void;
  onAmendClick: (trade: Trade) => void;
  onCancelClick: (trade: Trade) => void;
  onCancelSelectedClick: () => void;
}

function formatTime(iso?: string): string {
  if (!iso) return "--";
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleTimeString();
}

function getSortValue(trade: Trade, key: SortKey): string | number {
  switch (key) {
    case "notional":
      return trade.quantity * trade.price;
    case "updatedAt":
      return trade.updatedAt || trade.tradeTimestamp || "";
    default:
      return trade[key] ?? "";
  }
}

/**
 * Renders the trade blotter toolbar, sortable table, row actions, and pagination.
 */
export function TradeTable({
  trades,
  currentUserEmail,
  traderOptions,
  totalItems,
  totalPages,
  filter,
  selectedIds,
  highlightedId,
  isLoading,
  onFilterChange,
  onToggleSelect,
  onToggleSelectAll,
  onCreateClick,
  onAmendClick,
  onCancelClick,
  onCancelSelectedClick,
}: TradeTableProps) {
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDir, setSortDir] = useState<SortDirection>("asc");

  const normalizedUser = currentUserEmail.trim().toLowerCase();
  const isOwnedByUser = (trade: Trade) =>
    Boolean(normalizedUser) &&
    trade.trader.trim().toLowerCase() === normalizedUser;

  const displayedTrades = useMemo(() => {
    if (!sortKey) return trades;

    return [...trades].sort((a, b) => {
      const valA = getSortValue(a, sortKey);
      const valB = getSortValue(b, sortKey);

      if (typeof valA === "number" && typeof valB === "number") {
        return sortDir === "asc" ? valA - valB : valB - valA;
      }

      const cmp = String(valA).localeCompare(String(valB));
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [trades, sortKey, sortDir]);

  const selectableTrades = displayedTrades.filter(
    (t) => t.status === "ACTIVE" && isOwnedByUser(t)
  );
  const allSelectableSelected =
    selectableTrades.length > 0 &&
    selectableTrades.every((t) => selectedIds.includes(getTradeId(t)));

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  function renderSortIcon(key: SortKey) {
    if (sortKey !== key) {
      return <span className="sort-icon muted">⇅</span>;
    }
    return (
      <span className="sort-icon sort-active">
        {sortDir === "asc" ? "▲" : "▼"}
      </span>
    );
  }

  return (
    <section className="card blotter-card">
      {/* Toolbar */}
      <div className="blotter-toolbar">
        <div className="toolbar-group">
          <select
            aria-label="Filter by trader"
            value={filter.trader}
            onChange={(e) =>
              onFilterChange({
                trader: e.target.value,
                pageNumber: 1,
              })
            }
          >
            <option value="">All Traders</option>
            {traderOptions.map((email) => (
              <option key={email} value={email}>
                {email.toLowerCase() === normalizedUser
                  ? `${email} (You)`
                  : email}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={filter.status}
            onChange={(e) =>
              onFilterChange({
                status: e.target.value as "" | TradeStatus,
                pageNumber: 1,
              })
            }
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>

          <select
            aria-label="Filter by side"
            value={filter.side}
            onChange={(e) =>
              onFilterChange({
                side: e.target.value as "" | TradeSide,
                pageNumber: 1,
              })
            }
          >
            <option value="">All Sides</option>
            <option value="BUY">BUY</option>
            <option value="SELL">SELL</option>
          </select>

          <button
            type="button"
            className="btn btn-danger-outline"
            disabled={selectedIds.length === 0}
            onClick={onCancelSelectedClick}
          >
            Cancel Selected ({selectedIds.length})
          </button>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={onCreateClick}
        >
          + New Trade
        </button>
      </div>

      {/* Table */}
      <div className="table-scroll">
        <table className="trade-table">
          <thead>
            <tr>
              <th className="col-check">
                <input
                  type="checkbox"
                  aria-label="Select all of your active trades"
                  checked={allSelectableSelected}
                  disabled={selectableTrades.length === 0}
                  onChange={(e) => onToggleSelectAll(e.target.checked)}
                />
              </th>
              <th className="sortable" onClick={() => handleSort("symbol")}>
                Symbol {renderSortIcon("symbol")}
              </th>
              <th className="sortable" onClick={() => handleSort("trader")}>
                Trader {renderSortIcon("trader")}
              </th>
              <th className="sortable" onClick={() => handleSort("side")}>
                Side {renderSortIcon("side")}
              </th>
              <th
                className="text-right sortable"
                onClick={() => handleSort("quantity")}
              >
                Qty {renderSortIcon("quantity")}
              </th>
              <th
                className="text-right sortable"
                onClick={() => handleSort("price")}
              >
                Price {renderSortIcon("price")}
              </th>
              <th
                className="text-right sortable"
                onClick={() => handleSort("notional")}
              >
                Notional {renderSortIcon("notional")}
              </th>
              <th className="sortable" onClick={() => handleSort("book")}>
                Book {renderSortIcon("book")}
              </th>
              <th
                className="sortable"
                onClick={() => handleSort("counterParty")}
              >
                Counterparty {renderSortIcon("counterParty")}
              </th>
              <th className="sortable" onClick={() => handleSort("status")}>
                Status {renderSortIcon("status")}
              </th>
              <th className="sortable" onClick={() => handleSort("updatedAt")}>
                Updated {renderSortIcon("updatedAt")}
              </th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={12} className="empty-cell muted">
                  Loading trades...
                </td>
              </tr>
            ) : displayedTrades.length === 0 ? (
              <tr>
                <td colSpan={12} className="empty-cell muted">
                  No trades found. Click &ldquo;+ New Trade&rdquo; to create one.
                </td>
              </tr>
            ) : (
              displayedTrades.map((trade) => {
                const tradeId = getTradeId(trade);
                const isOwner = isOwnedByUser(trade);
                const isCancelled = trade.status === "CANCELLED";
                const canModify = isOwner && !isCancelled;
                const isSelected = selectedIds.includes(tradeId);
                const isHighlighted = tradeId === highlightedId;

                return (
                  <tr
                    key={tradeId}
                    className={`${isCancelled ? "row-cancelled" : ""} ${
                      isHighlighted ? "row-flash" : ""
                    }`}
                  >
                    <td>
                      {canModify && (
                        <input
                          type="checkbox"
                          aria-label={`Select trade ${tradeId}`}
                          checked={isSelected}
                          onChange={() => onToggleSelect(tradeId)}
                        />
                      )}
                    </td>
                    <td className="font-bold">{trade.symbol}</td>
                    <td className="trader-cell">
                      <span>{trade.trader}</span>
                      {isOwner && <span className="badge badge-you">You</span>}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          trade.side === "BUY" ? "badge-buy" : "badge-sell"
                        }`}
                      >
                        {trade.side}
                      </span>
                    </td>
                    <td className="text-right mono">{trade.quantity}</td>
                    <td className="text-right mono">
                      ${trade.price.toFixed(2)}
                    </td>
                    <td className="text-right mono">
                      $
                      {(trade.quantity * trade.price).toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td>{trade.book || "--"}</td>
                    <td>{trade.counterParty || "--"}</td>
                    <td>
                      <span
                        className={`badge-status ${
                          isCancelled ? "status-cancelled" : "status-active"
                        }`}
                      >
                        {trade.status}
                      </span>
                    </td>
                    <td className="mono muted">
                      {formatTime(trade.updatedAt || trade.tradeTimestamp)}
                    </td>
                    <td className="text-right actions-cell">
                      {canModify ? (
                        <>
                          <button
                            type="button"
                            className="btn btn-small btn-secondary"
                            onClick={() => onAmendClick(trade)}
                          >
                            Amend
                          </button>
                          <button
                            type="button"
                            className="btn btn-small btn-danger-outline"
                            onClick={() => onCancelClick(trade)}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <span className="muted">&mdash;</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="blotter-footer muted">
        <span>
          Showing {displayedTrades.length} of {totalItems} trades
        </span>

        <div className="pagination-controls">
          <button
            type="button"
            className="btn btn-small btn-secondary"
            disabled={filter.pageNumber <= 1}
            onClick={() =>
              onFilterChange({ pageNumber: filter.pageNumber - 1 })
            }
          >
            Previous
          </button>
          <span>
            Page {filter.pageNumber} of {Math.max(1, totalPages)}
          </span>
          <button
            type="button"
            className="btn btn-small btn-secondary"
            disabled={filter.pageNumber >= totalPages}
            onClick={() =>
              onFilterChange({ pageNumber: filter.pageNumber + 1 })
            }
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}
