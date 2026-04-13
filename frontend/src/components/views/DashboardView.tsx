"use client";

import { useEffect, useState } from "react";
import { getQuote, StockQuote } from "@/lib/api";
import { useWebSocket } from "@/hooks/useWebSocket";
import PriceTicker from "@/components/PriceTicker";
import StockChart from "@/components/StockChart";
import { getAggregates, PriceBar } from "@/lib/api";
import { Activity, Wifi, WifiOff } from "lucide-react";

const DEFAULT_SYMBOLS = ["AAPL", "MSFT", "GOOGL", "AMZN", "TSLA"];

export default function DashboardView() {
  const [quotes, setQuotes] = useState<Record<string, StockQuote>>({});
  const [chartSymbol, setChartSymbol] = useState("AAPL");
  const [chartData, setChartData] = useState<PriceBar[]>([]);
  const { prices, connected } = useWebSocket(DEFAULT_SYMBOLS);

  useEffect(() => {
    async function fetchQuotes() {
      const newQuotes: Record<string, StockQuote> = {};
      for (const s of DEFAULT_SYMBOLS) {
        try {
          newQuotes[s] = await getQuote(s);
        } catch {
          // skip failed quotes
        }
      }
      setQuotes(newQuotes);
    }
    fetchQuotes();
  }, []);

  useEffect(() => {
    async function fetchChart() {
      try {
        const today = new Date();
        const from = new Date(today);
        from.setMonth(from.getMonth() - 6);
        const data = await getAggregates(
          chartSymbol,
          "day",
          from.toISOString().split("T")[0],
          today.toISOString().split("T")[0]
        );
        setChartData(data);
      } catch {
        setChartData([]);
      }
    }
    fetchChart();
  }, [chartSymbol]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Market Overview</h1>
          <p className="text-sm text-[#94a3b8]">Real-time market data powered by Polygon.io</p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          {connected ? (
            <>
              <Wifi className="w-3.5 h-3.5 text-gain" />
              <span className="text-gain">Live</span>
            </>
          ) : (
            <>
              <WifiOff className="w-3.5 h-3.5 text-[#94a3b8]" />
              <span className="text-[#94a3b8]">Connecting...</span>
            </>
          )}
        </div>
      </div>

      {/* Price Tickers Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        {DEFAULT_SYMBOLS.map((symbol) => {
          const q = quotes[symbol];
          const live = prices[symbol];
          return (
            <button key={symbol} onClick={() => setChartSymbol(symbol)} className="text-left">
              <PriceTicker
                symbol={symbol}
                price={live?.price ?? q?.price ?? 0}
                change={q?.change ?? 0}
                changePercent={q?.change_percent ?? 0}
                prevPrice={q?.price}
              />
            </button>
          );
        })}
      </div>

      {/* Chart */}
      <StockChart data={chartData} symbol={chartSymbol} />

      {/* Market Status */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl bg-[#111827] border border-[#1e293b] p-4">
          <div className="flex items-center gap-2 text-[#94a3b8] text-sm mb-2">
            <Activity className="w-4 h-4" />
            WebSocket Events
          </div>
          <div className="text-2xl font-bold">{Object.keys(prices).length}</div>
          <div className="text-xs text-[#94a3b8]">Symbols streaming</div>
        </div>
        <div className="rounded-xl bg-[#111827] border border-[#1e293b] p-4">
          <div className="text-[#94a3b8] text-sm mb-2">Tracked Symbols</div>
          <div className="text-2xl font-bold">{DEFAULT_SYMBOLS.length}</div>
          <div className="text-xs text-[#94a3b8]">Market tickers</div>
        </div>
        <div className="rounded-xl bg-[#111827] border border-[#1e293b] p-4">
          <div className="text-[#94a3b8] text-sm mb-2">Data Source</div>
          <div className="text-lg font-bold">Polygon.io</div>
          <div className="text-xs text-[#94a3b8]">REST + WebSocket</div>
        </div>
      </div>
    </div>
  );
}
