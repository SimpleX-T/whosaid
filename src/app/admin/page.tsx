"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  Trophy,
  Users,
  Wallet,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Play,
  Clock,
} from "lucide-react";

interface Stats {
  totalPools: number;
  activePools: number;
  totalPlayers: number;
  totalRevenue: string;
  poolsChange: number;
  playersChange: number;
}

interface RecentActivity {
  id: number;
  type: "pool_created" | "game_started" | "game_ended" | "player_joined";
  message: string;
  time: string;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats>({
    totalPools: 0,
    activePools: 0,
    totalPlayers: 0,
    totalRevenue: "0",
    poolsChange: 0,
    playersChange: 0,
  });
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  async function fetchDashboardData() {
    try {
      const res = await fetch("/api/admin/dashboard");
      if (res.ok) {
        const data = await res.json();
        setStats(data.stats);
        setRecentActivity(data.recentActivity || []);
      }
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error);
    } finally {
      setLoading(false);
    }
  }

  const statCards = [
    {
      label: "Total Pools",
      value: stats.totalPools,
      change: stats.poolsChange,
      icon: Trophy,
      color: "violet",
    },
    {
      label: "Active Games",
      value: stats.activePools,
      icon: Play,
      color: "emerald",
    },
    {
      label: "Total Players",
      value: stats.totalPlayers,
      change: stats.playersChange,
      icon: Users,
      color: "blue",
    },
    {
      label: "Platform Revenue",
      value: `${stats.totalRevenue} ETH`,
      icon: Wallet,
      color: "amber",
    },
  ];

  const statStyles: Record<
    string,
    { iconBg: string; iconText: string; accent: string }
  > = {
    violet: {
      iconBg: "bg-violet-500/10",
      iconText: "text-violet-300",
      accent: "from-violet-500/30 to-purple-500/10",
    },
    emerald: {
      iconBg: "bg-emerald-500/10",
      iconText: "text-emerald-300",
      accent: "from-emerald-500/30 to-teal-500/10",
    },
    blue: {
      iconBg: "bg-blue-500/10",
      iconText: "text-blue-300",
      accent: "from-blue-500/30 to-cyan-500/10",
    },
    amber: {
      iconBg: "bg-amber-500/10",
      iconText: "text-amber-300",
      accent: "from-amber-500/30 to-orange-500/10",
    },
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case "pool_created":
        return <Trophy className="w-4 h-4 text-violet-400" />;
      case "game_started":
        return <Play className="w-4 h-4 text-emerald-400" />;
      case "game_ended":
        return <TrendingUp className="w-4 h-4 text-amber-400" />;
      case "player_joined":
        return <Users className="w-4 h-4 text-blue-400" />;
      default:
        return <Clock className="w-4 h-4 text-white/40" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner h-8 w-8" />
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-10 flex items-end justify-between">
        <div>
          <p className="text-[10px] font-pressstart uppercase tracking-[0.3em] text-white/35 mb-3">
            Operations
          </p>
          <h1 className="text-2xl font-pressstart mb-2">Dashboard</h1>
          <p className="text-white/40 text-sm">
            Live view of pools, players, and revenue
          </p>
        </div>
        <div className="text-[10px] font-pressstart uppercase tracking-[0.2em] text-white/30">
          Updated just now
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] p-5 shadow-[0_20px_50px_rgba(0,0,0,0.35)]"
          >
            <div
              className={`absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r ${
                statStyles[stat.color].accent
              }`}
            />
            <div className="flex justify-between items-start mb-4">
              <div
                className={`w-10 h-10 rounded-xl ${statStyles[stat.color].iconBg} flex items-center justify-center`}
              >
                <stat.icon
                  className={`w-5 h-5 ${statStyles[stat.color].iconText}`}
                />
              </div>
              {stat.change !== undefined && (
                <div
                  className={`flex items-center gap-1 rounded-full px-2 py-1 text-[11px] ${
                    stat.change >= 0
                      ? "bg-emerald-500/10 text-emerald-300"
                      : "bg-red-500/10 text-red-300"
                  }`}
                >
                  {stat.change >= 0 ? (
                    <ArrowUpRight className="w-3 h-3" />
                  ) : (
                    <ArrowDownRight className="w-3 h-3" />
                  )}
                  {Math.abs(stat.change)}%
                </div>
              )}
            </div>
            <div className="text-3xl font-black tracking-tight mb-1">
              {stat.value}
            </div>
            <div className="text-[10px] font-pressstart uppercase tracking-[0.25em] text-white/40">
              {stat.label}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Recent Activity */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="rounded-2xl border border-white/10 bg-white/[0.03] shadow-[0_20px_50px_rgba(0,0,0,0.35)]"
      >
        <div className="p-5 border-b border-white/10 flex items-center justify-between">
          <div>
            <h2 className="font-pressstart text-[11px]">Recent Activity</h2>
            <p className="text-xs text-white/40">
              Events from the latest games
            </p>
          </div>
          <span className="text-[10px] font-pressstart uppercase tracking-[0.2em] text-white/30">
            {recentActivity.length} events
          </span>
        </div>
        <div className="divide-y divide-white/10">
          {recentActivity.length === 0 ? (
            <div className="p-8 text-center text-white/40 text-sm">
              No recent activity
            </div>
          ) : (
            recentActivity.map((activity) => (
              <div
                key={activity.id}
                className="p-4 flex items-center gap-4 hover:bg-white/[0.03] transition-colors"
              >
                <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center">
                  {getActivityIcon(activity.type)}
                </div>
                <div className="flex-1">
                  <p className="text-sm">{activity.message}</p>
                  <p className="text-xs text-white/30 mt-0.5">
                    {activity.time}
                  </p>
                </div>
                <div className="text-[10px] font-pressstart text-white/25 uppercase tracking-[0.2em]">
                  {activity.type.replace("_", " ")}
                </div>
              </div>
            ))
          )}
        </div>
      </motion.div>
    </div>
  );
}
