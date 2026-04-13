"use client";

import { useState } from "react";
import TickerSearch from "@/components/TickerSearch";
import StockChart from "@/components/StockChart";
import { getAggregates, PriceBar } from "@/lib/api";

export default function SearchView() {
  const [chartData, setChartData] = useState<PriceBar[]>([]);
  const [selectedSymbol, setSelectedSymbol] = useState("");

  const handleSelect = async (symbol: string) => {
    setSelectedSymbol(symbol);
    try {
      const today = new Date();
      const from = new Date(today);
      from.setMonth(from.getMonth() - 6);
      const data = await getAggregates(
        symbol,
        "day",
        from.toISOString().split("T")[0],
        today.toISOString().split("T")[0]
      );
      setChartData(data);
    } catch {
      setChartData([]);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">Search Stocks</h1>
      <TickerSearch onSelect={handleSelect} />
      {selectedSymbol && <StockChart data={chartData} symbol={selectedSymbol} />}
    </div>
  );
}
