"use client";

import { cn, formatCurrency, formatPercent, formatNumber } from "@/lib/utils";
import { Holding } from "@/lib/api";
import { Trash2 } from "lucide-react";

interface HoldingsTableProps {
  holdings: Holding[];
  prices: Record<string, { price: number }>;
  onDelete: (holdingId: number) => void;
}

export default function HoldingsTable({ holdings, prices, onDelete }: HoldingsTableProps) {
  const rows = holdings.map((h) => {
    const currentPrice = prices[h.symbol]?.price ?? h.avg_cost;
    const marketValue = currentPrice * h.shares;
    const costBasis = h.avg_cost * h.shares;
    const pnl = marketValue - costBasis;
    const pnlPct = costBasis > 0 ? (pnl / costBasis) * 100 : 0;

    return { ...h, currentPrice, marketValue, costBasis, pnl, pnlPct };
  });

  const totalValue = rows.reduce((s, r) => s + r.marketValue, 0);
  const totalCost = rows.reduce((s, r) => s + r.costBasis, 0);
  const totalPnl = totalValue - totalCost;

  return (
    <div className="rounded-xl bg-[#111827] border border-[#1e293b] overflow-hidden">
      <div className="px-4 py-3 border-b border-[#1e293b] flex items-center justify-between">
        <h3 className="text-sm font-medium">Holdings</h3>
        <span className={cn("text-sm font-semibold", totalPnl >= 0 ? "text-gain" : "text-loss")}>
          Total P&L: {formatCurrency(totalPnl)}
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-[#94a3b8] text-xs uppercase tracking-wider">
              <th className="text-left px-4 py-3">Symbol</th>
              <th className="text-right px-4 py-3">Shares</th>
              <th className="text-right px-4 py-3">Avg Cost</th>
              <th className="text-right px-4 py-3">Price</th>
              <th className="text-right px-4 py-3">Market Value</th>
              <th className="text-right px-4 py-3">P&L</th>
              <th className="text-right px-4 py-3">P&L %</th>
              <th className="w-10"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-[#1e293b] hover:bg-white/[0.02] transition-colors">
                <td className="px-4 py-3 font-medium">{r.symbol}</td>
                <td className="text-right px-4 py-3">{formatNumber(r.shares)}</td>
                <td className="text-right px-4 py-3">{formatCurrency(r.avg_cost)}</td>
                <td className="text-right px-4 py-3">{formatCurrency(r.currentPrice)}</td>
                <td className="text-right px-4 py-3">{formatCurrency(r.marketValue)}</td>
                <td className={cn("text-right px-4 py-3 font-medium", r.pnl >= 0 ? "text-gain" : "text-loss")}>
                  {formatCurrency(r.pnl)}
                </td>
                <td className={cn("text-right px-4 py-3", r.pnlPct >= 0 ? "text-gain" : "text-loss")}>
                  {formatPercent(r.pnlPct)}
                </td>
                <td className="px-2">
                  <button onClick={() => onDelete(r.id)} className="p-1 text-[#94a3b8] hover:text-red-400 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={8} className="text-center px-4 py-8 text-[#94a3b8]">
                  No holdings yet. Add a stock to get started.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
