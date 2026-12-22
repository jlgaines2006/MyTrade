import {
  getTradeId,
  SortDirection,
  Trade,
  TradeFilter,
  TradeSide,
  TradeSortKey,
  TradeStatus,
} from "../models/trade";

interface SortColumnDef {
  key: TradeSortKey;
  label: string;
  align?: "left" | "right";
  initialDir: SortDirection;
}

const SORTABLE_COLUMNS: SortColumnDef[] = [
  { key: "symbol", label: "Symbol", initialDir: "asc" },
  { key: "trader", label: "Trader", initialDir: "asc" },
  { key: "side", label: "Side", initialDir: "asc" },
  { key: "quantity", label: "Qty", align: "right", initialDir: "desc" },
  { key: "price", label: "Price", align: "right", initialDir: "desc" },
  { key: "total", label: "Total", align: "right", initialDir: "desc" },
  { key: "book", label: "Book", initialDir: "asc" },
  { key: "counterParty", label: "Counterparty", initialDir: "asc" },
  { key: "status", label: "Status", initialDir: "asc" },
  { key: "updatedAt", label: "Updated", initialDir: "desc" },
];

const DEFAULT_SORT_KEY: TradeSortKey = "updatedAt";
const DEFAULT_SORT_DIR: SortDirection = "desc";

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

function formatDateTime(iso?: string): string {
  if (!iso) return "--";
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleString();
}

/**
 * Renders the trade blotter toolbar, server-sortable table, row actions, and pagination.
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
  const sortKey = filter.sortBy;
  const sortDir = filter.sortDir;

  const normalizedUser = currentUserEmail.trim().toLowerCase();
  const isOwnedByUser = (trade: Trade) =>
    Boolean(normalizedUser) &&
    trade.trader.trim().toLowerCase() === normalizedUser;

  const displayedTrades = trades;

  const selectableTrades = displayedTrades.filter(
    (t) => t.status === "ACTIVE" && isOwnedByUser(t)
  );
  const allSelectableSelected =
    selectableTrades.length > 0 &&
    selectableTrades.every((t) => selectedIds.includes(getTradeId(t)));

  const activeColumn =
    SORTABLE_COLUMNS.find((col) => col.key === sortKey) ??
    SORTABLE_COLUMNS[SORTABLE_COLUMNS.length - 1];
  const isDefaultSort =
    sortKey === DEFAULT_SORT_KEY && sortDir === DEFAULT_SORT_DIR;

  function handleSort(col: SortColumnDef) {
    if (sortKey === col.key) {
      onFilterChange({
        sortBy: col.key,
        sortDir: sortDir === "asc" ? "desc" : "asc",
        pageNumber: 1,
      });
    } else {
      onFilterChange({
        sortBy: col.key,
        sortDir: col.initialDir,
        pageNumber: 1,
      });
    }
  }

  function handleResetSort() {
    onFilterChange({
      sortBy: DEFAULT_SORT_KEY,
      sortDir: DEFAULT_SORT_DIR,
      pageNumber: 1,
    });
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

          <div className="sort-badge">
            <span className="muted">Sort:</span>
            <strong>
              {activeColumn.label} {sortDir === "asc" ? "↑" : "↓"}
            </strong>
            {!isDefaultSort && (
              <button
                type="button"
                className="link-button sort-reset-btn"
                onClick={handleResetSort}
              >
                Reset
              </button>
            )}
          </div>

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
              {SORTABLE_COLUMNS.map((col) => {
                const isActive = sortKey === col.key;
                const ariaSort = isActive
                  ? sortDir === "asc"
                    ? "ascending"
                    : "descending"
                  : "none";
                const arrow = isActive ? (sortDir === "asc" ? "▲" : "▼") : "⇅";

                return (
                  <th
                    key={col.key}
                    aria-sort={ariaSort}
                    className={col.align === "right" ? "text-right" : undefined}
                  >
                    <button
                      type="button"
                      className={`sort-btn ${isActive ? "is-active" : ""}`}
                      onClick={() => handleSort(col)}
                    >
                      <span>{col.label}</span>
                      <span className="sort-icon" aria-hidden="true">
                        {arrow}
                      </span>
                    </button>
                  </th>
                );
              })}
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
                    <td className="mono muted updated-cell">
                      {formatDateTime(trade.updatedAt || trade.tradeTimestamp)}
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
      {(() => {
        const safeTotalPages = Math.max(1, totalPages);
        const pageNumbers = Array.from(
          { length: safeTotalPages },
          (_, i) => i + 1
        );

        return (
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
              <label className="page-jump">
                <span>Page</span>
                <select
                  aria-label="Select page number"
                  className="page-select"
                  value={Math.min(filter.pageNumber, safeTotalPages)}
                  disabled={safeTotalPages <= 1}
                  onChange={(e) =>
                    onFilterChange({ pageNumber: Number(e.target.value) })
                  }
                >
                  {pageNumbers.map((page) => (
                    <option key={page} value={page}>
                      {page}
                    </option>
                  ))}
                </select>
                <span>of {safeTotalPages}</span>
              </label>
              <button
                type="button"
                className="btn btn-small btn-secondary"
                disabled={filter.pageNumber >= safeTotalPages}
                onClick={() =>
                  onFilterChange({ pageNumber: filter.pageNumber + 1 })
                }
              >
                Next
              </button>
            </div>
          </div>
        );
      })()}
    </section>
  );
}
