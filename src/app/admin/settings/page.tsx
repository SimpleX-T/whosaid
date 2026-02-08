"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "motion/react";
import {
  Settings,
  Database,
  Cpu,
  Globe,
  Zap,
  FileCode,
  Shield,
  Trash2,
  RefreshCw,
  Check,
  AlertCircle,
  Loader2,
} from "lucide-react";

interface ServiceStatus {
  database: boolean;
  gemini: boolean;
  neynar: boolean;
  pusher: boolean;
  contract: boolean;
}

interface DbStats {
  totalPools: number;
  totalGames: number;
  totalPlayers: number;
  totalKOLs: number;
  totalQuestions: number;
  totalAnswers: number;
}

interface SettingsData {
  questionTimeLimit: number;
  revealDuration: number;
  totalQuestions: number;
  platformFeePercent: number;
  services: ServiceStatus;
  dbStats: DbStats;
}

export default function AdminSettingsPage() {
  const [data, setData] = useState<SettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [purging, setPurging] = useState(false);
  const [purgeResult, setPurgeResult] = useState<string | null>(null);

  const fetchSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/settings");
      if (res.ok) {
        setData(await res.json());
      }
    } catch (error) {
      console.error("Failed to fetch settings:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const handlePurge = async () => {
    if (
      !confirm(
        "Purge all completed games older than 30 days? This cannot be undone."
      )
    )
      return;
    setPurging(true);
    setPurgeResult(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "purge_finished" }),
      });
      const result = await res.json();
      setPurgeResult(result.message || "Done");
      fetchSettings();
    } catch {
      setPurgeResult("Failed to purge");
    } finally {
      setPurging(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner h-8 w-8" />
      </div>
    );
  }

  const services = data?.services;
  const dbStats = data?.dbStats;

  const serviceList = [
    {
      name: "PostgreSQL",
      key: "database" as const,
      icon: Database,
      description: "Primary data store",
    },
    {
      name: "Google Gemini",
      key: "gemini" as const,
      icon: Cpu,
      description: "AI question generation",
    },
    {
      name: "Neynar",
      key: "neynar" as const,
      icon: Globe,
      description: "Farcaster integration",
    },
    {
      name: "Pusher",
      key: "pusher" as const,
      icon: Zap,
      description: "Real-time WebSocket events",
    },
    {
      name: "Smart Contract",
      key: "contract" as const,
      icon: FileCode,
      description: "On-chain pool management",
    },
  ];

  const gameParams = [
    {
      label: "Question Time",
      value: `${data?.questionTimeLimit || 15}s`,
      description: "Time to answer each question",
    },
    {
      label: "Reveal Duration",
      value: `${data?.revealDuration || 3}s`,
      description: "Time to show correct answer",
    },
    {
      label: "Questions per Game",
      value: data?.totalQuestions || 10,
      description: "Number of rounds per pool",
    },
    {
      label: "Platform Fee",
      value: `${data?.platformFeePercent || 5}%`,
      description: "Percentage taken from prize pool",
    },
  ];

  const dbStatsList = [
    { label: "Pools", value: dbStats?.totalPools || 0 },
    { label: "Games", value: dbStats?.totalGames || 0 },
    { label: "Players", value: dbStats?.totalPlayers || 0 },
    { label: "KOLs", value: dbStats?.totalKOLs || 0 },
    { label: "Questions", value: dbStats?.totalQuestions || 0 },
    { label: "Answers", value: dbStats?.totalAnswers || 0 },
  ];

  return (
    <div>
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <p className="text-[10px] font-pressstart uppercase tracking-[0.3em] text-white/35 mb-3">
            Configuration
          </p>
          <h1 className="text-xl font-pressstart mb-2">Settings</h1>
          <p className="text-white/40 text-sm">
            Platform configuration, services, and database overview
          </p>
        </div>
        <button
          onClick={fetchSettings}
          className="flex items-center gap-2 px-3 py-2 rounded-xl font-medium text-xs
            bg-white/5 hover:bg-white/10 border border-white/10 transition-all"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Service Status */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass rounded-2xl border border-white/5 overflow-hidden"
        >
          <div className="p-5 border-b border-white/5 flex items-center gap-3">
            <Shield className="w-4 h-4 text-violet-400" />
            <h2 className="font-pressstart text-[11px]">Service Status</h2>
          </div>
          <div className="divide-y divide-white/5">
            {serviceList.map((service) => {
              const isActive = services?.[service.key] ?? false;
              const Icon = service.icon;
              return (
                <div
                  key={service.key}
                  className="p-4 flex items-center gap-4 hover:bg-white/[0.02] transition-colors"
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      isActive ? "bg-emerald-500/10" : "bg-red-500/10"
                    }`}
                  >
                    <Icon
                      className={`w-5 h-5 ${isActive ? "text-emerald-400" : "text-red-400"}`}
                    />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-semibold">{service.name}</div>
                    <div className="text-[10px] text-white/30">
                      {service.description}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-2 h-2 rounded-full ${
                        isActive
                          ? "bg-emerald-400 animate-pulse"
                          : "bg-red-400"
                      }`}
                    />
                    <span
                      className={`text-[10px] font-pressstart ${
                        isActive ? "text-emerald-400" : "text-red-400"
                      }`}
                    >
                      {isActive ? "Connected" : "Not Configured"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Game Parameters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass rounded-2xl border border-white/5 overflow-hidden"
        >
          <div className="p-5 border-b border-white/5 flex items-center gap-3">
            <Settings className="w-4 h-4 text-violet-400" />
            <h2 className="font-pressstart text-[11px]">Game Parameters</h2>
          </div>
          <div className="divide-y divide-white/5">
            {gameParams.map((param) => (
              <div
                key={param.label}
                className="p-4 flex items-center justify-between hover:bg-white/[0.02] transition-colors"
              >
                <div>
                  <div className="text-sm font-semibold">{param.label}</div>
                  <div className="text-[10px] text-white/30">
                    {param.description}
                  </div>
                </div>
                <div className="text-lg font-black bg-gradient-to-r from-violet-300 to-pink-300 text-gradient">
                  {param.value}
                </div>
              </div>
            ))}
          </div>
          <div className="p-4 border-t border-white/5">
            <p className="text-[10px] text-white/25">
              Game parameters are configured in{" "}
              <code className="text-violet-300/60">
                src/lib/agent/gamemaster.ts
              </code>
              . Edit the file and redeploy to change them.
            </p>
          </div>
        </motion.div>

        {/* Database Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass rounded-2xl border border-white/5 overflow-hidden"
        >
          <div className="p-5 border-b border-white/5 flex items-center gap-3">
            <Database className="w-4 h-4 text-violet-400" />
            <h2 className="font-pressstart text-[11px]">Database Overview</h2>
          </div>
          <div className="grid grid-cols-3 gap-px bg-white/5">
            {dbStatsList.map((stat) => (
              <div
                key={stat.label}
                className="bg-[#0b0b16] p-4 text-center hover:bg-white/[0.03] transition-colors"
              >
                <div className="text-2xl font-black mb-1">
                  {stat.value.toLocaleString()}
                </div>
                <div className="text-[10px] font-pressstart uppercase tracking-[0.18em] text-white/40">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Maintenance Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="glass rounded-2xl border border-white/5 overflow-hidden"
        >
          <div className="p-5 border-b border-white/5 flex items-center gap-3">
            <Trash2 className="w-4 h-4 text-violet-400" />
            <h2 className="font-pressstart text-[11px]">Maintenance</h2>
          </div>
          <div className="p-5 space-y-4">
            {/* Purge old data */}
            <div className="rounded-xl border border-white/5 p-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <div className="text-sm font-semibold">
                    Purge Old Game Data
                  </div>
                  <div className="text-[10px] text-white/30">
                    Delete completed pools older than 30 days and their
                    associated data
                  </div>
                </div>
              </div>
              <button
                onClick={handlePurge}
                disabled={purging}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium
                  bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 transition-all
                  disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {purging ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                {purging ? "Purging..." : "Purge Data"}
              </button>
              {purgeResult && (
                <div className="mt-3 flex items-center gap-2 text-xs text-white/50">
                  {purgeResult.includes("Failed") ? (
                    <AlertCircle className="w-3.5 h-3.5 text-red-400" />
                  ) : (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  )}
                  {purgeResult}
                </div>
              )}
            </div>

            {/* Seed KOLs info */}
            <div className="rounded-xl border border-white/5 p-4">
              <div className="text-sm font-semibold mb-1">Seed KOLs</div>
              <div className="text-[10px] text-white/30 mb-3">
                Populate the KOL database from Farcaster profiles
              </div>
              <div className="glass rounded-lg px-3 py-2 text-xs text-white/50 font-mono">
                bun run db:seed
              </div>
            </div>

            {/* Reset DB info */}
            <div className="rounded-xl border border-white/5 p-4">
              <div className="text-sm font-semibold mb-1">Reset Database</div>
              <div className="text-[10px] text-white/30 mb-3">
                Push schema changes or reset the database entirely
              </div>
              <div className="glass rounded-lg px-3 py-2 text-xs text-white/50 font-mono">
                bun run db:push
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
