"use client";

import { useEffect, useRef, useState } from "react";
import { cn, formatCurrency, formatPercent } from "@/lib/utils";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

interface PriceTickerProps {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  prevPrice?: number;
}

export default function PriceTicker({ symbol, price, change, changePercent, prevPrice }: PriceTickerProps) {
  const [flash, setFlash] = useState<"up" | "down" | null>(null);
  const prevRef = useRef(prevPrice ?? price);

  useEffect(() => {
    if (price > prevRef.current) {
      setFlash("up");
    } else if (price < prevRef.current) {
      setFlash("down");
    }
    prevRef.current = price;

    const t = setTimeout(() => setFlash(null), 600);
    return () => clearTimeout(t);
  }, [price]);

  const isPositive = change >= 0;

  return (
    <div
      className={cn(
        "rounded-xl bg-[#111827] border border-[#1e293b] p-4 transition-all",
        flash === "up" && "flash-up",
        flash === "down" && "flash-down"
      )}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="font-semibold text-sm tracking-wide">{symbol}</span>
        {isPositive ? (
          <TrendingUp className="w-4 h-4 text-gain" />
        ) : change < 0 ? (
          <TrendingDown className="w-4 h-4 text-loss" />
        ) : (
          <Minus className="w-4 h-4 text-[#94a3b8]" />
        )}
      </div>
      <div className="text-2xl font-bold tracking-tight">{formatCurrency(price)}</div>
      <div className={cn("text-sm mt-1", isPositive ? "text-gain" : "text-loss")}>
        {isPositive ? "+" : ""}
        {formatCurrency(change)} ({formatPercent(changePercent)})
      </div>
    </div>
  );
}
