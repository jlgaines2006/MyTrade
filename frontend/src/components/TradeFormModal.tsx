import React, { useEffect, useState } from "react";
import { Price } from "../models/price";
import { Trade, TradeInput, TradeSide } from "../models/trade";

interface TradeFormModalProps {
  isOpen: boolean;
  editingTrade: Trade | null;
  livePrices: Record<string, Price>;
  onClose: () => void;
  onSubmit: (input: TradeInput) => Promise<void>;
}

const SYMBOLS = ["AAPL", "MSFT", "NVDA", "TSLA"];

/**
 * Reusable modal form for creating a new trade or amending an existing trade.
 */
export function TradeFormModal({
  isOpen,
  editingTrade,
  livePrices,
  onClose,
  onSubmit,
}: TradeFormModalProps) {
  const [symbol, setSymbol] = useState("AAPL");
  const [side, setSide] = useState<TradeSide>("BUY");
  const [quantity, setQuantity] = useState("100");
  const [price, setPrice] = useState("250.00");
  const [book, setBook] = useState("BOOK-01");
  const [counterParty, setCounterParty] = useState("CP-01");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);

    if (editingTrade) {
      setSymbol(editingTrade.symbol);
      setSide(editingTrade.side);
      setQuantity(String(editingTrade.quantity));
      setPrice(editingTrade.price.toFixed(2));
      setBook(editingTrade.book || "BOOK-01");
      setCounterParty(editingTrade.counterParty || "CP-01");
    } else {
      const defaultSymbol = "AAPL";
      const live = livePrices[defaultSymbol];
      setSymbol(defaultSymbol);
      setSide("BUY");
      setQuantity("100");
      setPrice(live ? live.price.toFixed(2) : "250.00");
      setBook("BOOK-01");
      setCounterParty("CP-01");
    }
  }, [isOpen, editingTrade]);

  if (!isOpen) return null;

  function handleUseLivePrice() {
    const live = livePrices[symbol];
    if (live) {
      setPrice(live.price.toFixed(2));
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    const parsedQty = Number(quantity);
    const parsedPrice = Number(price);

    if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
      setError("Quantity must be greater than 0.");
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError("Price must be greater than 0.");
      return;
    }

    setIsSaving(true);
    try {
      await onSubmit({
        symbol,
        side,
        quantity: parsedQty,
        price: parsedPrice,
        book: book.trim(),
        counterParty: counterParty.trim(),
        status: editingTrade ? editingTrade.status : "ACTIVE",
        tradeTimestamp:
          editingTrade?.tradeTimestamp ?? new Date().toISOString(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save trade");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="card modal-card">
        <div className="modal-header">
          <h2>
            {editingTrade ? `Amend Trade (${editingTrade.symbol})` : "New Trade"}
          </h2>
          <button
            type="button"
            className="icon-close"
            aria-label="Close modal"
            onClick={onClose}
          >
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body form-stack">
          {error && <div className="alert-error">{error}</div>}

          <div className="grid-2">
            <div className="field">
              <label htmlFor="trade-symbol">Symbol</label>
              <select
                id="trade-symbol"
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
              >
                {SYMBOLS.map((sym) => (
                  <option key={sym} value={sym}>
                    {sym}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="trade-side">Side</label>
              <select
                id="trade-side"
                value={side}
                onChange={(e) => setSide(e.target.value as TradeSide)}
              >
                <option value="BUY">BUY</option>
                <option value="SELL">SELL</option>
              </select>
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label htmlFor="trade-qty">Quantity</label>
              <input
                id="trade-qty"
                type="number"
                min="1"
                step="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <div className="label-row">
                <label htmlFor="trade-price">Price ($)</label>
                {livePrices[symbol] && (
                  <button
                    type="button"
                    className="link-button"
                    onClick={handleUseLivePrice}
                  >
                    Use live (${livePrices[symbol].price.toFixed(2)})
                  </button>
                )}
              </div>
              <input
                id="trade-price"
                type="number"
                min="0.01"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label htmlFor="trade-book">Book</label>
              <input
                id="trade-book"
                type="text"
                value={book}
                onChange={(e) => setBook(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="trade-cp">Counterparty</label>
              <input
                id="trade-cp"
                type="text"
                value={counterParty}
                onChange={(e) => setCounterParty(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSaving}
            >
              {isSaving
                ? "Saving..."
                : editingTrade
                ? "Save Changes"
                : "Submit Trade"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
