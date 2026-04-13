"use client";

import { useState, FormEvent } from "react";
import { TrendingUp, Loader2 } from "lucide-react";
import { login, register } from "@/lib/api";

interface AuthFormProps {
  onAuth: (token: string) => void;
}

export default function AuthForm({ onAuth }: AuthFormProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isLogin) {
        const data = await login(email, password);
        onAuth(data.access_token);
      } else {
        await register(email, password, fullName);
        const data = await login(email, password);
        onAuth(data.access_token);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-full max-w-sm">
        <div className="flex items-center justify-center gap-2 mb-8">
          <TrendingUp className="w-8 h-8 text-brand-500" />
          <span className="text-2xl font-bold tracking-tight">PulseBoard</span>
        </div>

        <div className="bg-[#111827] border border-[#1e293b] rounded-xl p-6">
          <h2 className="text-lg font-semibold mb-4">{isLogin ? "Sign In" : "Create Account"}</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <input
                type="text"
                placeholder="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full bg-[#1e293b] border border-[#334155] rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-brand-500"
              />
            )}
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full bg-[#1e293b] border border-[#334155] rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-brand-500"
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              className="w-full bg-[#1e293b] border border-[#334155] rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-brand-500"
            />

            {error && <div className="text-red-400 text-sm">{error}</div>}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded-lg py-2.5 text-sm font-medium flex items-center justify-center gap-2 transition-colors"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {isLogin ? "Sign In" : "Create Account"}
            </button>
          </form>

          <div className="mt-4 text-center text-sm text-[#94a3b8]">
            {isLogin ? "Don't have an account?" : "Already have an account?"}{" "}
            <button onClick={() => setIsLogin(!isLogin)} className="text-brand-500 hover:underline">
              {isLogin ? "Sign Up" : "Sign In"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
