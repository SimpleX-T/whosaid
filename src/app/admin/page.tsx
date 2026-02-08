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
      <div className="mb-8">
        <h1 className="text-2xl font-black mb-1">Dashboard</h1>
        <p className="text-white/40 text-sm">
          Overview of your game operations
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="glass rounded-2xl p-5 border border-white/5"
          >
            <div className="flex justify-between items-start mb-4">
              <div
                className={`w-10 h-10 rounded-xl bg-${stat.color}-500/10 flex items-center justify-center`}
              >
                <stat.icon className={`w-5 h-5 text-${stat.color}-400`} />
              </div>
              {stat.change !== undefined && (
                <div
                  className={`flex items-center gap-1 text-xs ${stat.change >= 0 ? "text-emerald-400" : "text-red-400"}`}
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
            <div className="text-2xl font-black mb-1">{stat.value}</div>
            <div className="text-xs text-white/40">{stat.label}</div>
          </motion.div>
        ))}
      </div>

      {/* Recent Activity */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="glass rounded-2xl border border-white/5"
      >
        <div className="p-5 border-b border-white/5">
          <h2 className="font-bold">Recent Activity</h2>
        </div>
        <div className="divide-y divide-white/5">
          {recentActivity.length === 0 ? (
            <div className="p-8 text-center text-white/40 text-sm">
              No recent activity
            </div>
          ) : (
            recentActivity.map((activity) => (
              <div
                key={activity.id}
                className="p-4 flex items-center gap-4 hover:bg-white/[0.02] transition-colors"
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
              </div>
            ))
          )}
        </div>
      </motion.div>
    </div>
  );
}
