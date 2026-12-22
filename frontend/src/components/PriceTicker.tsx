import { Price } from "../models/price";

interface PriceTickerProps {
  prices: Record<string, Price>;
}

const SYMBOLS = ["AAPL", "MSFT", "NVDA", "TSLA"];

/**
 * Displays live market prices pushed from price-update-service (PricesRoom).
 */
export function PriceTicker({ prices }: PriceTickerProps) {
  return (
    <section className="section" aria-label="Live Market Prices">
      <div className="section-label-row muted">
        <span className="section-label">Live Market Prices</span>
        <span>Real-time feeds</span>
      </div>

      <div className="grid-4">
        {SYMBOLS.map((symbol) => {
          const item = prices[symbol];
          if (!item) {
            return (
              <div key={symbol} className="card ticker-card">
                <div>
                  <div className="ticker-symbol">{symbol}</div>
                  <div className="muted">Waiting for feed...</div>
                </div>
                <div className="mono muted">--</div>
              </div>
            );
          }

          const pct = item.percentDifference * 100;
          const isUp = pct >= 0;

          return (
            <div key={symbol} className="card ticker-card">
              <div>
                <div className="ticker-symbol">{item.symbol}</div>
                <div className="muted">Open ${item.openingPrice.toFixed(2)}</div>
              </div>
              <div className="ticker-right mono">
                <div className="ticker-price">${item.price.toFixed(2)}</div>
                <div className={isUp ? "text-up" : "text-down"}>
                  {isUp ? "+" : ""}
                  {pct.toFixed(2)}%
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
