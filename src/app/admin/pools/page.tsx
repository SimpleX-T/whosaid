"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Plus,
  Pencil,
  RefreshCw,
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

const getStatusBadge = (status: string) => {
  const styles = {
    OPEN: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
    STARTED: "bg-amber-500/15 text-amber-400 border-amber-500/20",
    COMPLETED: "bg-white/10 text-white/50 border-white/10",
  };
  return styles[status as keyof typeof styles] || styles.COMPLETED;
};

export default function AdminPoolsPage() {
  const [pools, setPools] = useState<Pool[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingPool, setEditingPool] = useState<Pool | null>(null);

  const fetchPools = useCallback(async (showSpinner = true) => {
    try {
      if (showSpinner) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      const res = await fetch("/api/admin/pools");
      if (res.ok) {
        const data = await res.json();
        setPools(data.pools || []);
        setLastUpdated(new Date().toISOString());
      }
    } catch (error) {
      console.error("Failed to fetch pools:", error);
    } finally {
      if (showSpinner) {
        setLoading(false);
      } else {
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchPools();
  }, [fetchPools]);

  const openPools = pools.filter((pool) => pool.status === "OPEN");
  const startedPools = pools.filter((pool) => pool.status === "STARTED");
  const completedPools = pools.filter((pool) => pool.status === "COMPLETED");

  const handleEdit = (pool: Pool) => {
    setEditingPool(pool);
    setShowEditModal(true);
  };

  const handleEndGame = async (pool: Pool) => {
    if (!confirm(`End Pool #${pool.id}? This will mark it as completed.`)) return;
    try {
      const res = await fetch("/api/admin/pools", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: pool.id }),
      });
      if (res.ok) {
        fetchPools(false);
      } else {
        const data = await res.json();
        alert(data.error || "Failed to end pool");
      }
    } catch {
      alert("Failed to end pool");
    }
  };

  const handleEndAll = async () => {
    const active = pools.filter((p) => p.status !== "COMPLETED");
    if (active.length === 0) return;
    if (!confirm(`End all ${active.length} active pools? This cannot be undone.`)) return;
    for (const pool of active) {
      try {
        await fetch("/api/admin/pools", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: pool.id }),
        });
      } catch {
        // continue ending others
      }
    }
    fetchPools(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner h-8 w-8" />
      </div>
    );
  }

  const openCount = pools.filter((pool) => pool.status === "OPEN").length;
  const startedCount = pools.filter((pool) => pool.status === "STARTED").length;
  const completedCount = pools.filter((pool) => pool.status === "COMPLETED").length;

  return (
    <div>
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-xl font-pressstart mb-2">Pool Management</h1>
          <p className="text-white/40 text-sm">Create and manage game pools</p>
          <div className="text-[10px] font-pressstart uppercase tracking-[0.2em] text-white/30 mt-3">
            {openCount} open · {startedCount} live · {completedCount} completed
            {lastUpdated && (
              <span className="ml-2">
                · Updated {new Date(lastUpdated).toLocaleTimeString()}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3">
          {(openCount + startedCount) > 0 && (
            <button
              onClick={handleEndAll}
              className="flex items-center gap-2 px-3 py-2 rounded-xl font-medium text-xs
                bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 transition-all"
            >
              <X className="w-4 h-4" />
              End All
            </button>
          )}
          <button
            onClick={() => fetchPools(false)}
            disabled={refreshing}
            className="flex items-center gap-2 px-3 py-2 rounded-xl font-medium text-xs
              bg-white/5 hover:bg-white/10 border border-white/10 transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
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
      </div>

      <div className="space-y-8">
        <PoolsSection
          title="Open Pools"
          subtitle="Waiting to start"
          pools={openPools}
          emptyMessage="No open pools right now."
          showActions
          onEdit={handleEdit}
          onEndGame={handleEndGame}
        />
        <PoolsSection
          title="Live Pools"
          subtitle="Games in progress"
          pools={startedPools}
          emptyMessage="No live games yet."
          showActions
          onEndGame={handleEndGame}
        />
        <PoolsSection
          title="Completed Pools"
          subtitle="Recently finished games"
          pools={completedPools}
          emptyMessage="No completed pools yet."
        />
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

      {/* Edit Pool Modal */}
      <AnimatePresence>
        {showEditModal && editingPool && (
          <EditPoolModal
            pool={editingPool}
            onClose={() => {
              setShowEditModal(false);
              setEditingPool(null);
            }}
            onUpdated={fetchPools}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function toLocalDateTimeInput(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const tzOffset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - tzOffset).toISOString().slice(0, 16);
}

interface PoolsSectionProps {
  title: string;
  subtitle: string;
  pools: Pool[];
  emptyMessage: string;
  showActions?: boolean;
  onEdit?: (pool: Pool) => void;
  onEndGame?: (pool: Pool) => void;
}

function PoolsSection({
  title,
  subtitle,
  pools,
  emptyMessage,
  showActions = false,
  onEdit,
  onEndGame,
}: PoolsSectionProps) {
  const columnCount = showActions ? 7 : 6;
  return (
    <section>
      <div className="flex items-center justify-between mb-3">
        <div>
          <h2 className="text-[13px] font-pressstart">{title}</h2>
          <p className="text-xs text-white/40">{subtitle}</p>
        </div>
        <span className="text-[10px] font-pressstart uppercase tracking-[0.2em] text-white/30">
          {pools.length} pools
        </span>
      </div>
      <div className="glass rounded-2xl border border-white/5 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/5">
                <th className="text-left text-[10px] font-pressstart text-white/40 uppercase tracking-[0.2em] px-5 py-4">
                  Pool
                </th>
                <th className="text-left text-[10px] font-pressstart text-white/40 uppercase tracking-[0.2em] px-5 py-4">
                  Status
                </th>
                <th className="text-left text-[10px] font-pressstart text-white/40 uppercase tracking-[0.2em] px-5 py-4">
                  Players
                </th>
                <th className="text-left text-[10px] font-pressstart text-white/40 uppercase tracking-[0.2em] px-5 py-4">
                  Entry Fee
                </th>
                <th className="text-left text-[10px] font-pressstart text-white/40 uppercase tracking-[0.2em] px-5 py-4">
                  Prize Pool
                </th>
                <th className="text-left text-[10px] font-pressstart text-white/40 uppercase tracking-[0.2em] px-5 py-4">
                  Start Time
                </th>
                {showActions && (
                  <th className="text-right text-[10px] font-pressstart text-white/40 uppercase tracking-[0.2em] px-5 py-4">
                    Actions
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {pools.length === 0 ? (
                <tr>
                  <td
                    colSpan={columnCount}
                    className="px-5 py-12 text-center text-white/40 text-sm"
                  >
                    {emptyMessage}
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
                    {showActions && (
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {pool.status === "OPEN" && onEdit && (
                            <button
                              onClick={() => onEdit(pool)}
                              title="Edit pool"
                              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium
                                bg-white/5 hover:bg-white/10 border border-white/10 transition-all"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              Edit
                            </button>
                          )}
                          {onEndGame && (
                            <button
                              onClick={() => onEndGame(pool)}
                              title="End this game"
                              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium
                                bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 transition-all"
                            >
                              <X className="w-3.5 h-3.5" />
                              End
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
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
          <h2 className="font-pressstart text-[12px]">Create New Pool</h2>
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
                  min="1"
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

interface EditPoolModalProps {
  pool: Pool;
  onClose: () => void;
  onUpdated: () => void;
}

function EditPoolModal({ pool, onClose, onUpdated }: EditPoolModalProps) {
  const [entryFee, setEntryFee] = useState(pool.entryFee);
  const [maxPlayers, setMaxPlayers] = useState(pool.maxPlayers.toString());
  const [startTime, setStartTime] = useState(
    toLocalDateTimeInput(pool.startTime)
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/admin/pools", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: pool.id,
          entryFee,
          maxPlayers: parseInt(maxPlayers),
          startTime: startTime ? new Date(startTime).toISOString() : null,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to update pool");
      }

      setSuccess(true);
      setTimeout(() => {
        onUpdated();
        onClose();
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update pool");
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
          <div>
            <h2 className="font-pressstart text-[12px]">
              Edit Pool #{pool.id}
            </h2>
            <p className="text-xs text-white/40">
              Only OPEN pools can be updated
            </p>
          </div>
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
              <h3 className="font-bold mb-1">Pool Updated!</h3>
              <p className="text-sm text-white/40">
                Changes are live on the dashboard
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
                  min="1"
                  max="100"
                  value={maxPlayers}
                  onChange={(e) => setMaxPlayers(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10
                    focus:border-violet-500/50 focus:outline-none text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-white/50 mb-2">
                  Start Time (local)
                </label>
                <input
                  type="datetime-local"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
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
                    Updating...
                  </>
                ) : (
                  "Save Changes"
                )}
              </button>
            </>
          )}
        </form>
      </motion.div>
    </motion.div>
  );
}
