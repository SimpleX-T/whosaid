"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { useMiniApp } from "@neynar/react";

interface GameEntry {
  poolId: number;
  poolStatus: string;
  entryFee: string;
  prizePool: string;
  playerCount: number;
  score: number;
  rank: number;
  totalPlayers: number;
  correctAnswers: number;
  totalAnswered: number;
  avgResponseTime: number;
  playedAt: string;
}

interface Stats {
  totalGames: number;
  completedGames: number;
  totalScore: number;
  wins: number;
  top3Finishes: number;
  accuracy: number;
  totalCorrect: number;
  totalAnswered: number;
}

interface HistoryData {
  fid: number;
  stats: Stats;
  games: GameEntry[];
}

export default function HistoryClient() {
  const router = useRouter();
  const { context } = useMiniApp();
  const fid = context?.user?.fid ?? null;
  const [data, setData] = useState<HistoryData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchHistory = useCallback(async () => {
    if (!fid) {
      setLoading(false);
      return;
    }
    try {
      const res = await fetch(`/api/game/history?fid=${fid}`);
      if (res.ok) {
        setData(await res.json());
      }
    } catch (error) {
      console.error("Failed to fetch history:", error);
    } finally {
      setLoading(false);
    }
  }, [fid]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  return (
    <div className="min-h-screen bg-[#08080d] text-white relative overflow-hidden">
      <div className="absolute inset-0 bg-grid pointer-events-none" />
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-violet-600/12 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-0 w-[350px] h-[350px] bg-teal-500/6 rounded-full blur-[100px]" />
      </div>

      <div className="relative z-10 max-w-md mx-auto px-5 py-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-6"
        >
          <div>
            <h1 className="text-2xl font-black tracking-tight">Game History</h1>
            <p className="text-xs text-white/35 mt-0.5">
              Your past games and performance
            </p>
          </div>
          <button
            onClick={() => router.push("/")}
            className="glass rounded-xl px-3 py-2 text-xs text-white/50 hover:text-white/80 transition-colors"
          >
            ← Home
          </button>
        </motion.div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-24">
            <div className="spinner h-10 w-10 mb-4" />
            <p className="text-xs text-white/30">Loading history...</p>
          </div>
        ) : !fid ? (
          <div className="text-center py-24">
            <div className="w-20 h-20 rounded-2xl gradient-violet mx-auto mb-5 flex items-center justify-center text-3xl shadow-lg shadow-violet-600/20">
              👤
            </div>
            <p className="text-white/50 font-medium mb-1">Not connected</p>
            <p className="text-white/25 text-sm">
              Connect your Farcaster account to see game history
            </p>
          </div>
        ) : !data || data.games.length === 0 ? (
          <div className="text-center py-24">
            <div className="w-20 h-20 rounded-2xl gradient-violet mx-auto mb-5 flex items-center justify-center text-3xl shadow-lg shadow-violet-600/20">
              🎮
            </div>
            <p className="text-white/50 font-medium mb-1">No games yet</p>
            <p className="text-white/25 text-sm mb-6">
              Join a pool to start playing!
            </p>
            <button
              onClick={() => router.push("/pools")}
              className="px-6 py-3 rounded-2xl font-bold text-sm bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 shadow-lg shadow-violet-600/20"
            >
              Browse Pools
            </button>
          </div>
        ) : (
          <>
            {/* Stats overview */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="grid grid-cols-4 gap-2 mb-6"
            >
              {[
                { label: "Games", value: data.stats.totalGames, emoji: "🎮" },
                { label: "Wins", value: data.stats.wins, emoji: "🏆" },
                { label: "Top 3", value: data.stats.top3Finishes, emoji: "🥇" },
                { label: "Accuracy", value: `${data.stats.accuracy}%`, emoji: "🎯" },
              ].map((stat, i) => (
                <div
                  key={stat.label}
                  className="glass rounded-2xl p-3 text-center border border-white/5"
                >
                  <div className="text-lg mb-0.5">{stat.emoji}</div>
                  <div className="text-lg font-black">{stat.value}</div>
                  <div className="text-[9px] text-white/35 uppercase tracking-wider">
                    {stat.label}
                  </div>
                </div>
              ))}
            </motion.div>

            {/* Total score bar */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="glass rounded-2xl p-4 mb-6 border border-white/5 flex items-center justify-between"
            >
              <div>
                <div className="text-xs text-white/40 mb-0.5">Total Score</div>
                <div className="text-2xl font-black bg-gradient-to-r from-violet-300 to-pink-300 text-gradient">
                  {data.stats.totalScore.toLocaleString()}
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-white/40 mb-0.5">
                  {data.stats.totalCorrect}/{data.stats.totalAnswered} correct
                </div>
                <div className="w-24 h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-500 to-pink-500"
                    style={{ width: `${data.stats.accuracy}%` }}
                  />
                </div>
              </div>
            </motion.div>

            {/* Game list */}
            <div className="space-y-3">
              <h2 className="text-xs font-semibold text-white/40 uppercase tracking-wider px-1">
                Past Games
              </h2>
              {data.games.map((game, i) => (
                <motion.button
                  key={game.poolId}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 + i * 0.04 }}
                  onClick={() =>
                    game.poolStatus === "COMPLETED"
                      ? router.push(`/results/${game.poolId}`)
                      : router.push(`/game/${game.poolId}`)
                  }
                  className="w-full glass rounded-2xl p-4 border border-white/5 hover:border-white/10 transition-all text-left"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm ${
                          game.rank === 1
                            ? "gradient-amber"
                            : game.rank <= 3
                              ? "gradient-violet"
                              : "bg-white/10"
                        }`}
                      >
                        {game.rank === 1
                          ? "🥇"
                          : game.rank === 2
                            ? "🥈"
                            : game.rank === 3
                              ? "🥉"
                              : `#${game.rank}`}
                      </div>
                      <div>
                        <div className="text-sm font-semibold">
                          Pool #{game.poolId}
                        </div>
                        <div className="text-[10px] text-white/30">
                          {new Date(game.playedAt).toLocaleDateString()}{" "}
                          &middot; {game.playerCount} players
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold bg-gradient-to-r from-violet-300 to-pink-300 text-gradient">
                        {game.score.toLocaleString()} pts
                      </div>
                      <div className="text-[10px] text-white/30">
                        Rank {game.rank}/{game.totalPlayers}
                      </div>
                    </div>
                  </div>

                  {/* Mini stats row */}
                  <div className="flex gap-3 text-[10px] text-white/40">
                    <span>
                      ✓ {game.correctAnswers}/{game.totalAnswered} correct
                    </span>
                    <span>⚡ {game.avgResponseTime}s avg</span>
                    {game.poolStatus === "COMPLETED" && (
                      <span className="text-emerald-400/60">Finished</span>
                    )}
                    {game.poolStatus === "STARTED" && (
                      <span className="text-amber-400/60">In progress</span>
                    )}
                  </div>
                </motion.button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
