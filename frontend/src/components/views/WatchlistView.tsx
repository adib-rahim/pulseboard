"use client";

import { useEffect, useState, useCallback } from "react";
import { getWatchlist, addToWatchlist, removeFromWatchlist, getQuote, WatchlistItem, StockQuote } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { useWebSocket } from "@/hooks/useWebSocket";
import PriceTicker from "@/components/PriceTicker";
import TickerSearch from "@/components/TickerSearch";
import { Star, Trash2, Loader2 } from "lucide-react";

export default function WatchlistView() {
  const { token } = useAuth();
  const [items, setItems] = useState<WatchlistItem[]>([]);
  const [quotes, setQuotes] = useState<Record<string, StockQuote>>({});
  const [loading, setLoading] = useState(true);

  const symbols = items.map((i) => i.symbol);
  const { prices } = useWebSocket(symbols);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await getWatchlist(token);
      setItems(data);

      const quoteResults = await Promise.allSettled(data.map((i) => getQuote(i.symbol)));
      const newQuotes: Record<string, StockQuote> = {};
      quoteResults.forEach((r, idx) => {
        if (r.status === "fulfilled") newQuotes[data[idx].symbol] = r.value;
      });
      setQuotes(newQuotes);
    } catch {
      // handle error
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async (symbol: string) => {
    if (!token) return;
    await addToWatchlist(token, symbol);
    await load();
  };

  const handleRemove = async (itemId: number) => {
    if (!token) return;
    await removeFromWatchlist(token, itemId);
    setItems((prev) => prev.filter((i) => i.id !== itemId));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin text-brand-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">Watchlist</h1>

      <TickerSearch onAdd={handleAdd} addLabel="Add to Watchlist" />

      {items.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {items.map((item) => {
            const q = quotes[item.symbol];
            const live = prices[item.symbol];
            return (
              <div key={item.id} className="relative group">
                <PriceTicker
                  symbol={item.symbol}
                  price={live?.price ?? q?.price ?? 0}
                  change={q?.change ?? 0}
                  changePercent={q?.change_percent ?? 0}
                />
                <button
                  onClick={() => handleRemove(item.id)}
                  className="absolute top-2 right-2 p-1.5 rounded-lg bg-[#1e293b] text-[#94a3b8] hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-16 text-[#94a3b8]">
          <Star className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>Your watchlist is empty. Search and add stocks above.</p>
        </div>
      )}
    </div>
  );
}
