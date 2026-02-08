"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Users as UsersIcon, Trophy, Wallet, Search } from "lucide-react";

interface User {
  id: number;
  fid: number;
  username: string;
  pfpUrl: string | null;
  isAgent: boolean;
  gamesPlayed: number;
  totalWins: number;
  totalEarnings: string;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchUsers();
  }, []);

  async function fetchUsers() {
    try {
      const res = await fetch("/api/admin/users");
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users || []);
      }
    } catch (error) {
      console.error("Failed to fetch users:", error);
    } finally {
      setLoading(false);
    }
  }

  const filteredUsers = users.filter(
    (user) =>
      user.username?.toLowerCase().includes(search.toLowerCase()) ||
      user.fid.toString().includes(search),
  );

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
          <h1 className="text-xl font-pressstart mb-2">Players</h1>
          <p className="text-[10px] font-pressstart uppercase tracking-[0.2em] text-white/40">
            {users.length} total &middot;{" "}
            {users.filter((u) => !u.isAgent).length} human &middot;{" "}
            {users.filter((u) => u.isAgent).length} agents
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="mb-6">
        <div className="relative max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by username or FID..."
            className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/5 border border-white/10
              focus:border-violet-500/50 focus:outline-none text-sm"
          />
        </div>
      </div>

      {/* Users Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredUsers.length === 0 ? (
          <div className="col-span-full glass rounded-2xl border border-white/5 p-12 text-center text-white/40 text-sm">
            {search
              ? "No users found matching your search."
              : "No users have played yet."}
          </div>
        ) : (
          filteredUsers.map((user, i) => (
            <motion.div
              key={user.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="glass rounded-2xl border border-white/5 p-5 hover:border-white/10 transition-colors"
            >
              <div className="flex items-center gap-4 mb-4">
                {user.pfpUrl ? (
                  <img
                    src={user.pfpUrl}
                    alt={user.username}
                    className="w-12 h-12 rounded-xl object-cover"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-600/20 to-purple-600/20 flex items-center justify-center">
                    <UsersIcon className="w-5 h-5 text-violet-400" />
                  </div>
                )}
                <div>
                  <div className="font-semibold flex items-center gap-1.5">
                    @{user.username || "anonymous"}
                    {user.isAgent && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-400 border border-cyan-500/20 font-bold">
                        BOT
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-white/30">FID: {user.fid}</div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="text-center p-3 rounded-xl bg-white/5">
                  <div className="text-lg font-bold">{user.gamesPlayed}</div>
                  <div className="text-[10px] font-pressstart uppercase tracking-[0.18em] text-white/40">
                    Games
                  </div>
                </div>
                <div className="text-center p-3 rounded-xl bg-white/5">
                  <div className="text-lg font-bold flex items-center justify-center gap-1">
                    <Trophy className="w-3 h-3 text-amber-400" />
                    {user.totalWins}
                  </div>
                  <div className="text-[10px] font-pressstart uppercase tracking-[0.18em] text-white/40">
                    Wins
                  </div>
                </div>
                <div className="text-center p-3 rounded-xl bg-white/5">
                  <div className="text-lg font-bold flex items-center justify-center gap-1">
                    <Wallet className="w-3 h-3 text-emerald-400" />
                    {user.totalEarnings}
                  </div>
                  <div className="text-[10px] font-pressstart uppercase tracking-[0.18em] text-white/40">
                    ETH
                  </div>
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
