"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Plus,
  X,
  Trophy,
  Users as UsersIcon,
  Clock,
  AlertCircle,
  Check,
  Loader2,
} from "lucide-react";

interface Pool {
  id: number;
  contractId: number;
  entryFee: string;
  prizePool: string;
  maxPlayers: number;
  playerCount: number;
  status: "OPEN" | "STARTED" | "COMPLETED";
  startTime: string;
  createdAt: string;
}

export default function AdminPoolsPage() {
  const [pools, setPools] = useState<Pool[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const fetchPools = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/pools");
      if (res.ok) {
        const data = await res.json();
        setPools(data.pools || []);
      }
    } catch (error) {
      console.error("Failed to fetch pools:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPools();
  }, [fetchPools]);

  const getStatusBadge = (status: string) => {
    const styles = {
      OPEN: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
      STARTED: "bg-amber-500/15 text-amber-400 border-amber-500/20",
      COMPLETED: "bg-white/10 text-white/50 border-white/10",
    };
    return styles[status as keyof typeof styles] || styles.COMPLETED;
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
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-black mb-1">Pool Management</h1>
          <p className="text-white/40 text-sm">Create and manage game pools</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm
            bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500
            shadow-lg shadow-violet-600/20 transition-all active:scale-[0.98]"
        >
          <Plus className="w-4 h-4" />
          Create Pool
        </button>
      </div>

      {/* Pools Table */}
      <div className="glass rounded-2xl border border-white/5 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/5">
                <th className="text-left text-xs font-semibold text-white/40 uppercase tracking-wider px-5 py-4">
                  Pool
                </th>
                <th className="text-left text-xs font-semibold text-white/40 uppercase tracking-wider px-5 py-4">
                  Status
                </th>
                <th className="text-left text-xs font-semibold text-white/40 uppercase tracking-wider px-5 py-4">
                  Players
                </th>
                <th className="text-left text-xs font-semibold text-white/40 uppercase tracking-wider px-5 py-4">
                  Entry Fee
                </th>
                <th className="text-left text-xs font-semibold text-white/40 uppercase tracking-wider px-5 py-4">
                  Prize Pool
                </th>
                <th className="text-left text-xs font-semibold text-white/40 uppercase tracking-wider px-5 py-4">
                  Start Time
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {pools.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center text-white/40 text-sm"
                  >
                    No pools created yet. Click &quot;Create Pool&quot; to get
                    started.
                  </td>
                </tr>
              ) : (
                pools.map((pool, i) => (
                  <motion.tr
                    key={pool.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.05 }}
                    className="hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-violet-600/20 to-purple-600/20 flex items-center justify-center">
                          <Trophy className="w-4 h-4 text-violet-400" />
                        </div>
                        <div>
                          <div className="font-semibold text-sm">
                            Pool #{pool.id}
                          </div>
                          <div className="text-[10px] text-white/30">
                            Contract #{pool.contractId}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-semibold border ${getStatusBadge(pool.status)}`}
                      >
                        {pool.status}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <UsersIcon className="w-4 h-4 text-white/30" />
                        <span className="text-sm">
                          {pool.playerCount}/{pool.maxPlayers}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-sm font-mono">
                      {pool.entryFee} ETH
                    </td>
                    <td className="px-5 py-4">
                      <span className="text-sm font-mono font-bold bg-gradient-to-r from-violet-300 to-pink-300 text-gradient">
                        {pool.prizePool} ETH
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2 text-sm text-white/50">
                        <Clock className="w-4 h-4" />
                        {new Date(pool.startTime).toLocaleString()}
                      </div>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Pool Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <CreatePoolModal
            onClose={() => setShowCreateModal(false)}
            onCreated={fetchPools}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

interface CreatePoolModalProps {
  onClose: () => void;
  onCreated: () => void;
}

function CreatePoolModal({ onClose, onCreated }: CreatePoolModalProps) {
  const [entryFee, setEntryFee] = useState("0.001");
  const [maxPlayers, setMaxPlayers] = useState("10");
  const [startMinutes, setStartMinutes] = useState("10");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/admin/pools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entryFee,
          maxPlayers: parseInt(maxPlayers),
          startMinutes: parseInt(startMinutes),
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to create pool");
      }

      setSuccess(true);
      setTimeout(() => {
        onCreated();
        onClose();
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create pool");
    } finally {
      setLoading(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md glass rounded-2xl border border-white/10 overflow-hidden"
      >
        {/* Header */}
        <div className="p-5 border-b border-white/5 flex justify-between items-center">
          <h2 className="font-bold text-lg">Create New Pool</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-white/5 transition-colors"
          >
            <X className="w-4 h-4 text-white/40" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {success ? (
            <div className="py-8 text-center">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-4">
                <Check className="w-8 h-8 text-emerald-400" />
              </div>
              <h3 className="font-bold mb-1">Pool Created!</h3>
              <p className="text-sm text-white/40">
                The pool is now open for players
              </p>
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs text-white/50 mb-2">
                  Entry Fee (ETH)
                </label>
                <input
                  type="text"
                  value={entryFee}
                  onChange={(e) => setEntryFee(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10
                    focus:border-violet-500/50 focus:outline-none text-sm font-mono"
                  placeholder="0.001"
                />
              </div>

              <div>
                <label className="block text-xs text-white/50 mb-2">
                  Max Players
                </label>
                <input
                  type="number"
                  min="2"
                  max="100"
                  value={maxPlayers}
                  onChange={(e) => setMaxPlayers(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10
                    focus:border-violet-500/50 focus:outline-none text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-white/50 mb-2">
                  Start Time (minutes from now)
                </label>
                <input
                  type="number"
                  min="1"
                  max="1440"
                  value={startMinutes}
                  onChange={(e) => setStartMinutes(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10
                    focus:border-violet-500/50 focus:outline-none text-sm"
                />
              </div>

              {error && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl font-bold text-sm
                  bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500
                  shadow-lg shadow-violet-600/20 transition-all active:scale-[0.98]
                  disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Create Pool"
                )}
              </button>
            </>
          )}
        </form>
      </motion.div>
    </motion.div>
  );
}
