"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "motion/react";
import { TrendingUp, Users, Trophy, Wallet, Calendar } from "lucide-react";

interface AnalyticsData {
  totalRevenue: string;
  totalGames: number;
  totalPlayers: number;
  averagePlayersPerGame: number;
  dailyStats: Array<{
    date: string;
    games: number;
    players: number;
    revenue: string;
  }>;
}

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<"7d" | "30d" | "all">("7d");

  const fetchAnalytics = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/analytics?period=${period}`);
      if (res.ok) {
        const data = await res.json();
        setData(data);
      }
    } catch (error) {
      console.error("Failed to fetch analytics:", error);
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner h-8 w-8" />
      </div>
    );
  }

  const stats = [
    {
      label: "Total Revenue",
      value: `${data?.totalRevenue || "0"} ETH`,
      icon: Wallet,
      color: "emerald",
    },
    {
      label: "Total Games",
      value: data?.totalGames || 0,
      icon: Trophy,
      color: "violet",
    },
    {
      label: "Total Players",
      value: data?.totalPlayers || 0,
      icon: Users,
      color: "blue",
    },
    {
      label: "Avg Players/Game",
      value: data?.averagePlayersPerGame?.toFixed(1) || "0",
      icon: TrendingUp,
      color: "amber",
    },
  ];

  return (
    <div>
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-black mb-1">Analytics</h1>
          <p className="text-white/40 text-sm">Platform performance metrics</p>
        </div>

        {/* Period Selector */}
        <div className="flex items-center gap-1 glass rounded-xl p-1">
          {(["7d", "30d", "all"] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-4 py-2 rounded-lg text-xs font-medium transition-all
                ${
                  period === p
                    ? "bg-violet-600 text-white"
                    : "text-white/50 hover:text-white hover:bg-white/5"
                }`}
            >
              {p === "7d" ? "7 Days" : p === "30d" ? "30 Days" : "All Time"}
            </button>
          ))}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="glass rounded-2xl p-5 border border-white/5"
          >
            <div className="flex items-center gap-3 mb-3">
              <div
                className={`w-10 h-10 rounded-xl bg-${stat.color}-500/10 flex items-center justify-center`}
              >
                <stat.icon className={`w-5 h-5 text-${stat.color}-400`} />
              </div>
              <span className="text-xs text-white/40">{stat.label}</span>
            </div>
            <div className="text-2xl font-black">{stat.value}</div>
          </motion.div>
        ))}
      </div>

      {/* Daily Stats Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="glass rounded-2xl border border-white/5 overflow-hidden"
      >
        <div className="p-5 border-b border-white/5 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-white/40" />
          <h2 className="font-bold">Daily Breakdown</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/5">
                <th className="text-left text-xs font-semibold text-white/40 uppercase tracking-wider px-5 py-4">
                  Date
                </th>
                <th className="text-left text-xs font-semibold text-white/40 uppercase tracking-wider px-5 py-4">
                  Games
                </th>
                <th className="text-left text-xs font-semibold text-white/40 uppercase tracking-wider px-5 py-4">
                  Players
                </th>
                <th className="text-left text-xs font-semibold text-white/40 uppercase tracking-wider px-5 py-4">
                  Revenue
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {!data?.dailyStats?.length ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-5 py-12 text-center text-white/40 text-sm"
                  >
                    No data available for this period
                  </td>
                </tr>
              ) : (
                data.dailyStats.map((day) => (
                  <tr
                    key={day.date}
                    className="hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="px-5 py-4 text-sm">
                      {new Date(day.date).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-4 text-sm">{day.games}</td>
                    <td className="px-5 py-4 text-sm">{day.players}</td>
                    <td className="px-5 py-4 text-sm font-mono">
                      {day.revenue} ETH
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  );
}
