import { Trade } from "../models/trade";

interface TradeSummaryProps {
  trades: Trade[];
  totalItems: number;
  myTradesCount: number;
}

/**
 * Shows quick KPI counts and active notional value for the current blotter view.
 */
export function TradeSummary({
  trades,
  totalItems,
  myTradesCount,
}: TradeSummaryProps) {
  const activeCount = trades.filter((t) => t.status === "ACTIVE").length;
  const cancelledCount = trades.filter((t) => t.status === "CANCELLED").length;
  const activeNotional = trades
    .filter((t) => t.status === "ACTIVE")
    .reduce((sum, t) => sum + t.quantity * t.price, 0);

  return (
    <section className="grid-5" aria-label="Trade Summary">
      <div className="card kpi-card">
        <div className="muted">Matching Trades</div>
        <div className="kpi-value mono">{totalItems}</div>
      </div>

      <div className="card kpi-card">
        <div className="muted">My Trades</div>
        <div className="kpi-value mono text-primary">{myTradesCount}</div>
      </div>

      <div className="card kpi-card">
        <div className="muted">Active (This Page)</div>
        <div className="kpi-value mono text-up">{activeCount}</div>
      </div>

      <div className="card kpi-card">
        <div className="muted">Cancelled (This Page)</div>
        <div className="kpi-value mono muted">{cancelledCount}</div>
      </div>

      <div className="card kpi-card">
        <div className="muted">Active Notional (Page)</div>
        <div className="kpi-value mono">
          $
          {activeNotional.toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </div>
      </div>
    </section>
  );
}
