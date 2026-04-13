"use client";

import { useMemo } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { PriceBar } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";

interface StockChartProps {
  data: PriceBar[];
  symbol: string;
}

export default function StockChart({ data, symbol }: StockChartProps) {
  const chartData = useMemo(
    () =>
      data.map((bar) => ({
        date: new Date(bar.timestamp).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        close: bar.close,
        volume: bar.volume,
      })),
    [data]
  );

  const isPositive = chartData.length >= 2 && chartData[chartData.length - 1].close >= chartData[0].close;
  const color = isPositive ? "#22c55e" : "#ef4444";

  if (chartData.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-[#94a3b8]">
        No chart data available for {symbol}
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-[#111827] border border-[#1e293b] p-4">
      <h3 className="text-sm font-medium text-[#94a3b8] mb-4">{symbol} Price Chart</h3>
      <ResponsiveContainer width="100%" height={300}>
        <AreaChart data={chartData}>
          <defs>
            <linearGradient id={`gradient-${symbol}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.3} />
              <stop offset="95%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
          <XAxis dataKey="date" tick={{ fill: "#94a3b8", fontSize: 11 }} tickLine={false} axisLine={false} />
          <YAxis
            tick={{ fill: "#94a3b8", fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v: number) => formatCurrency(v)}
            domain={["auto", "auto"]}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#1e293b",
              border: "1px solid #334155",
              borderRadius: "8px",
              color: "#e2e8f0",
            }}
            formatter={(value: number) => [formatCurrency(value), "Price"]}
          />
          <Area type="monotone" dataKey="close" stroke={color} fill={`url(#gradient-${symbol})`} strokeWidth={2} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
