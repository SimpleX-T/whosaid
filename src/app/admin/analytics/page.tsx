"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "motion/react";
import {
  TrendingUp,
  Users,
  Trophy,
  Wallet,
  Calendar,
  BarChart3,
} from "lucide-react";

interface DailyStat {
  date: string;
  games: number;
  players: number;
  revenue: string;
}

interface AnalyticsData {
  totalRevenue: string;
  totalGames: number;
  totalPlayers: number;
  averagePlayersPerGame: number;
  dailyStats: DailyStat[];
}

/* ── Tiny chart primitives ── */

function BarChart({
  data,
  valueKey,
  color,
  label,
}: {
  data: DailyStat[];
  valueKey: "games" | "players";
  color: string;
  label: string;
}) {
  const reversed = [...data].reverse(); // oldest first
  const values = reversed.map((d) =>
    valueKey === "games" ? d.games : d.players
  );
  const max = Math.max(...values, 1);
  const barCount = reversed.length;
  const chartW = 100; // % based
  const chartH = 160;
  const barGap = barCount > 14 ? 1 : 2;
  const barW = barCount > 0 ? (chartW - barGap * barCount) / barCount : 4;

  return (
    <div className="glass rounded-2xl border border-white/5 overflow-hidden">
      <div className="p-4 border-b border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-white/40" />
          <h3 className="font-pressstart text-[10px]">{label}</h3>
        </div>
        <span className="text-[10px] text-white/25">
          {reversed.length} days
        </span>
      </div>
      <div className="p-4">
        {barCount === 0 ? (
          <div className="flex items-center justify-center h-[160px] text-white/20 text-sm">
            No data
          </div>
        ) : (
          <div className="relative" style={{ height: chartH }}>
            {/* Y-axis labels */}
            <div className="absolute left-0 top-0 bottom-0 flex flex-col justify-between text-[9px] text-white/25 font-mono pr-2 w-8">
              <span>{max}</span>
              <span>{Math.round(max / 2)}</span>
              <span>0</span>
            </div>
            {/* Bars area */}
            <div className="ml-10 h-full flex items-end gap-[2px]">
              {reversed.map((d, i) => {
                const val = valueKey === "games" ? d.games : d.players;
                const pct = max > 0 ? (val / max) * 100 : 0;
                return (
                  <div
                    key={d.date}
                    className="flex-1 group relative"
                    style={{ height: "100%" }}
                  >
                    {/* Tooltip */}
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block z-10">
                      <div className="bg-black/90 border border-white/10 rounded-lg px-2 py-1.5 text-[9px] text-white whitespace-nowrap shadow-lg">
                        <div className="font-bold">{val}</div>
                        <div className="text-white/40">
                          {new Date(d.date).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}
                        </div>
                      </div>
                    </div>
                    <div className="absolute bottom-0 inset-x-0 flex justify-center">
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${Math.max(pct, 2)}%` }}
                        transition={{ delay: i * 0.02, duration: 0.4 }}
                        className={`w-full max-w-[20px] rounded-t-sm ${color} group-hover:opacity-80 transition-opacity`}
                        style={{ minHeight: val > 0 ? 4 : 1 }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {/* X-axis labels */}
        {barCount > 0 && (
          <div className="ml-10 flex justify-between mt-2 text-[8px] text-white/20 font-mono">
            <span>
              {new Date(reversed[0].date).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })}
            </span>
            {reversed.length > 2 && (
              <span>
                {new Date(
                  reversed[Math.floor(reversed.length / 2)].date
                ).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                })}
              </span>
            )}
            <span>
              {new Date(
                reversed[reversed.length - 1].date
              ).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function RevenueChart({ data }: { data: DailyStat[] }) {
  const reversed = [...data].reverse();
  if (reversed.length === 0) return null;

  const values = reversed.map((d) => parseFloat(d.revenue));
  const max = Math.max(...values, 0.0001);
  const chartH = 160;

  // Build cumulative data for area chart
  let cumulative = 0;
  const cumulativeData = reversed.map((d) => {
    cumulative += parseFloat(d.revenue);
    return { ...d, cumulative };
  });
  const cMax = Math.max(cumulative, 0.0001);

  // Build SVG path for area chart
  const w = 400;
  const h = 120;
  const points = cumulativeData.map((d, i) => ({
    x: (i / Math.max(cumulativeData.length - 1, 1)) * w,
    y: h - (d.cumulative / cMax) * h * 0.9,
  }));

  const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  const areaPath = `${linePath} L ${w} ${h} L 0 ${h} Z`;

  return (
    <div className="glass rounded-2xl border border-white/5 overflow-hidden">
      <div className="p-4 border-b border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Wallet className="w-4 h-4 text-white/40" />
          <h3 className="font-pressstart text-[10px]">Revenue Trend</h3>
        </div>
        <span className="text-[10px] text-emerald-400 font-mono font-bold">
          {cumulative.toFixed(4)} ETH total
        </span>
      </div>
      <div className="p-4">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="w-full"
          style={{ height: 140 }}
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgb(139,92,246)" stopOpacity="0.4" />
              <stop offset="100%" stopColor="rgb(139,92,246)" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          <motion.path
            d={areaPath}
            fill="url(#revGrad)"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8 }}
          />
          <motion.path
            d={linePath}
            fill="none"
            stroke="rgb(139,92,246)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.2 }}
          />
          {/* Dots at each point */}
          {points.map((p, i) => (
            <circle
              key={i}
              cx={p.x}
              cy={p.y}
              r="3"
              fill="rgb(139,92,246)"
              opacity="0.6"
            />
          ))}
        </svg>
        {/* X axis */}
        <div className="flex justify-between mt-1 text-[8px] text-white/20 font-mono">
          <span>
            {new Date(reversed[0].date).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
            })}
          </span>
          <span>
            {new Date(
              reversed[reversed.length - 1].date
            ).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
            })}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ── Main page ── */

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
    setLoading(true);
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

  const statStyles: Record<
    string,
    { iconBg: string; iconText: string; accent: string }
  > = {
    emerald: {
      iconBg: "bg-emerald-500/10",
      iconText: "text-emerald-400",
      accent: "from-emerald-500/30 to-teal-500/10",
    },
    violet: {
      iconBg: "bg-violet-500/10",
      iconText: "text-violet-400",
      accent: "from-violet-500/30 to-purple-500/10",
    },
    blue: {
      iconBg: "bg-blue-500/10",
      iconText: "text-blue-400",
      accent: "from-blue-500/30 to-cyan-500/10",
    },
    amber: {
      iconBg: "bg-amber-500/10",
      iconText: "text-amber-400",
      accent: "from-amber-500/30 to-orange-500/10",
    },
  };

  return (
    <div>
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <p className="text-[10px] font-pressstart uppercase tracking-[0.3em] text-white/35 mb-3">
            Metrics
          </p>
          <h1 className="text-xl font-pressstart mb-2">Analytics</h1>
          <p className="text-white/40 text-sm">
            Platform performance metrics and trends
          </p>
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
            className="relative overflow-hidden rounded-2xl border border-white/5 bg-white/[0.03] p-5"
          >
            <div
              className={`absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r ${statStyles[stat.color].accent}`}
            />
            <div className="flex items-center gap-3 mb-3">
              <div
                className={`w-10 h-10 rounded-xl ${statStyles[stat.color].iconBg} flex items-center justify-center`}
              >
                <stat.icon
                  className={`w-5 h-5 ${statStyles[stat.color].iconText}`}
                />
              </div>
              <span className="text-[10px] font-pressstart uppercase tracking-[0.2em] text-white/40">
                {stat.label}
              </span>
            </div>
            <div className="text-2xl font-black">{stat.value}</div>
          </motion.div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <BarChart
            data={data?.dailyStats || []}
            valueKey="games"
            color="bg-violet-500"
            label="Games per Day"
          />
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
        >
          <BarChart
            data={data?.dailyStats || []}
            valueKey="players"
            color="bg-blue-500"
            label="Players per Day"
          />
        </motion.div>
      </div>

      {/* Revenue Chart */}
      {(data?.dailyStats || []).length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mb-8"
        >
          <RevenueChart data={data?.dailyStats || []} />
        </motion.div>
      )}

      {/* Daily Stats Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45 }}
        className="glass rounded-2xl border border-white/5 overflow-hidden"
      >
        <div className="p-5 border-b border-white/5 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-white/40" />
          <h2 className="font-pressstart text-[11px]">Daily Breakdown</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/5">
                <th className="text-left text-[10px] font-pressstart text-white/40 uppercase tracking-[0.2em] px-5 py-4">
                  Date
                </th>
                <th className="text-left text-[10px] font-pressstart text-white/40 uppercase tracking-[0.2em] px-5 py-4">
                  Games
                </th>
                <th className="text-left text-[10px] font-pressstart text-white/40 uppercase tracking-[0.2em] px-5 py-4">
                  Players
                </th>
                <th className="text-left text-[10px] font-pressstart text-white/40 uppercase tracking-[0.2em] px-5 py-4">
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
                    <td className="px-5 py-4 text-sm font-mono">
                      {day.games}
                    </td>
                    <td className="px-5 py-4 text-sm font-mono">
                      {day.players}
                    </td>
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
