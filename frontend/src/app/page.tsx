"use client";

import { useState } from "react";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import Sidebar from "@/components/Sidebar";
import AuthForm from "@/components/AuthForm";
import DashboardView from "@/components/views/DashboardView";
import PortfolioView from "@/components/views/PortfolioView";
import WatchlistView from "@/components/views/WatchlistView";
import SearchView from "@/components/views/SearchView";

function AppContent() {
  const { token, setToken, logout } = useAuth();
  const [activeView, setActiveView] = useState("dashboard");

  if (!token) {
    return <AuthForm onAuth={setToken} />;
  }

  const views: Record<string, React.ReactNode> = {
    dashboard: <DashboardView />,
    portfolio: <PortfolioView />,
    watchlist: <WatchlistView />,
    search: <SearchView />,
  };

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar activeView={activeView} onViewChange={setActiveView} onLogout={logout} />
      <main className="flex-1 overflow-y-auto p-6">{views[activeView] ?? <DashboardView />}</main>
    </div>
  );
}

export default function Home() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
