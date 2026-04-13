"use client";

import { useState, useEffect, useCallback } from "react";
import { Search, Plus, Loader2 } from "lucide-react";
import { searchTickers, getQuote, StockQuote } from "@/lib/api";
import { formatCurrency, formatPercent, cn } from "@/lib/utils";

interface TickerSearchProps {
  onSelect?: (symbol: string) => void;
  onAdd?: (symbol: string) => void;
  addLabel?: string;
}

export default function TickerSearch({ onSelect, onAdd, addLabel = "Add" }: TickerSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ symbol: string; name: string }[]>([]);
  const [quote, setQuote] = useState<StockQuote | null>(null);
  const [loading, setLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);

  const search = useCallback(async (q: string) => {
    if (q.length < 1) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      const data = await searchTickers(q);
      setResults(data);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => search(query), 300);
    return () => clearTimeout(timer);
  }, [query, search]);

  const handleSelect = async (symbol: string) => {
    setShowResults(false);
    setQuery(symbol);
    onSelect?.(symbol);
    try {
      const q = await getQuote(symbol);
      setQuote(q);
    } catch {
      setQuote(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94a3b8]" />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setShowResults(true);
          }}
          onFocus={() => setShowResults(true)}
          placeholder="Search stocks (e.g. AAPL, Tesla)..."
          className="w-full bg-[#1e293b] border border-[#334155] rounded-lg pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-brand-500 transition-colors"
        />
        {loading && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94a3b8] animate-spin" />}

        {showResults && results.length > 0 && (
          <div className="absolute z-50 w-full mt-1 bg-[#1e293b] border border-[#334155] rounded-lg shadow-xl max-h-60 overflow-y-auto">
            {results.map((r) => (
              <button
                key={r.symbol}
                onClick={() => handleSelect(r.symbol)}
                className="w-full px-4 py-2.5 text-left text-sm hover:bg-white/5 flex justify-between items-center transition-colors"
              >
                <span className="font-medium">{r.symbol}</span>
                <span className="text-[#94a3b8] text-xs truncate ml-2 max-w-[60%]">{r.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {quote && (
        <div className="rounded-xl bg-[#111827] border border-[#1e293b] p-4 flex items-center justify-between">
          <div>
            <div className="font-semibold">{quote.symbol}</div>
            <div className="text-2xl font-bold">{formatCurrency(quote.price)}</div>
            <div className={cn("text-sm", quote.change >= 0 ? "text-gain" : "text-loss")}>
              {quote.change >= 0 ? "+" : ""}
              {formatCurrency(quote.change)} ({formatPercent(quote.change_percent)})
            </div>
          </div>
          {onAdd && (
            <button
              onClick={() => onAdd(quote.symbol)}
              className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 rounded-lg text-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              {addLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
