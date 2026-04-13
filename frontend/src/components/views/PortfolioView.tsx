"use client";

import { useEffect, useState, useCallback } from "react";
import {
  getPortfolios,
  getPortfolio,
  createPortfolio,
  deletePortfolio,
  addHolding,
  deleteHolding,
  Portfolio,
  PortfolioDetail,
} from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { useWebSocket } from "@/hooks/useWebSocket";
import HoldingsTable from "@/components/HoldingsTable";
import TickerSearch from "@/components/TickerSearch";
import { Plus, Trash2, Loader2, Briefcase } from "lucide-react";
import { cn } from "@/lib/utils";

export default function PortfolioView() {
  const { token } = useAuth();
  const [portfolios, setPortfolios] = useState<Portfolio[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [detail, setDetail] = useState<PortfolioDetail | null>(null);
  const [newName, setNewName] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [loading, setLoading] = useState(true);

  const holdingSymbols = detail?.holdings.map((h) => h.symbol) ?? [];
  const { prices } = useWebSocket(holdingSymbols);

  const loadPortfolios = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await getPortfolios(token);
      setPortfolios(data);
      if (data.length > 0 && !activeId) setActiveId(data[0].id);
    } catch {
      // handle error
    } finally {
      setLoading(false);
    }
  }, [token, activeId]);

  const loadDetail = useCallback(async () => {
    if (!token || !activeId) return;
    try {
      const data = await getPortfolio(token, activeId);
      setDetail(data);
    } catch {
      setDetail(null);
    }
  }, [token, activeId]);

  useEffect(() => {
    loadPortfolios();
  }, [loadPortfolios]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleCreatePortfolio = async () => {
    if (!token || !newName.trim()) return;
    await createPortfolio(token, newName.trim());
    setNewName("");
    await loadPortfolios();
  };

  const handleDeletePortfolio = async (id: number) => {
    if (!token) return;
    await deletePortfolio(token, id);
    setActiveId(null);
    setDetail(null);
    await loadPortfolios();
  };

  const handleAddHolding = async (symbol: string) => {
    if (!token || !activeId) return;
    await addHolding(token, activeId, { symbol, shares: 1, avg_cost: 0 });
    await loadDetail();
  };

  const handleDeleteHolding = async (holdingId: number) => {
    if (!token || !activeId) return;
    await deleteHolding(token, activeId, holdingId);
    await loadDetail();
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
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Portfolio</h1>
        <button
          onClick={() => setShowAdd(!showAdd)}
          className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 rounded-lg text-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Portfolio
        </button>
      </div>

      {/* Create portfolio */}
      {showAdd && (
        <div className="flex gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Portfolio name..."
            className="flex-1 bg-[#1e293b] border border-[#334155] rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-brand-500"
          />
          <button onClick={handleCreatePortfolio} className="bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 rounded-lg text-sm">
            Create
          </button>
        </div>
      )}

      {/* Portfolio tabs */}
      {portfolios.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-2">
          {portfolios.map((p) => (
            <div key={p.id} className="flex items-center gap-1">
              <button
                onClick={() => setActiveId(p.id)}
                className={cn(
                  "px-4 py-2 rounded-lg text-sm whitespace-nowrap transition-colors",
                  activeId === p.id ? "bg-brand-600/20 text-brand-500 border border-brand-600/50" : "bg-[#1e293b] text-[#94a3b8] hover:text-white"
                )}
              >
                <Briefcase className="w-3.5 h-3.5 inline mr-1.5" />
                {p.name}
              </button>
              <button onClick={() => handleDeletePortfolio(p.id)} className="p-1 text-[#94a3b8] hover:text-red-400">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Holdings */}
      {detail && (
        <>
          <TickerSearch onAdd={handleAddHolding} addLabel="Add to Portfolio" />
          <HoldingsTable holdings={detail.holdings} prices={prices} onDelete={handleDeleteHolding} />
        </>
      )}

      {portfolios.length === 0 && !showAdd && (
        <div className="text-center py-16 text-[#94a3b8]">
          <Briefcase className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>No portfolios yet. Create one to start tracking your investments.</p>
        </div>
      )}
    </div>
  );
}
