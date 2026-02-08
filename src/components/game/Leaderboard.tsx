'use client'

import { motion } from 'motion/react'
import type { LeaderboardEntry } from '~/lib/store/game-store'

interface LeaderboardProps {
  entries: LeaderboardEntry[]
  currentFid: number | null
  compact?: boolean
}

export function Leaderboard({ entries, currentFid, compact = false }: LeaderboardProps) {
  if (entries.length === 0) return null

  const displayEntries = compact ? entries.slice(0, 5) : entries

  return (
    <div className="w-full">
      <h3 className="text-[10px] font-bold text-white/30 uppercase tracking-widest mb-2 px-1">
        Leaderboard
      </h3>
      <div className="glass rounded-2xl overflow-hidden divide-y divide-white/[0.04]">
        {displayEntries.map((entry, index) => {
          const isCurrentUser = entry.fid === currentFid
          const medal =
            index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : null

          return (
            <motion.div
              key={entry.fid}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.04 }}
              className={`
                flex items-center gap-2.5 py-2.5 px-3.5
                ${isCurrentUser ? 'bg-violet-500/8' : ''}
              `}
            >
              <span className="text-sm w-6 text-center flex-shrink-0">
                {medal || (
                  <span className="text-xs text-white/25 font-mono">{index + 1}</span>
                )}
              </span>

              <div className="w-7 h-7 rounded-lg overflow-hidden bg-white/[0.06] flex-shrink-0">
                {entry.pfpUrl ? (
                  <img
                    src={entry.pfpUrl}
                    alt={entry.username || ''}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[10px] text-white/30 font-bold">
                    ?
                  </div>
                )}
              </div>

              <span
                className={`text-sm flex-1 truncate flex items-center gap-1 ${
                  isCurrentUser ? 'text-violet-300 font-semibold' : 'text-white/60'
                }`}
              >
                {entry.username || `FID:${entry.fid}`}
                {entry.isAgent && (
                  <span className="text-[8px] px-1 py-px rounded bg-cyan-500/15 text-cyan-400 border border-cyan-500/20 font-bold flex-shrink-0">
                    BOT
                  </span>
                )}
                {isCurrentUser && (
                  <span className="text-violet-400/60 text-[10px]">(you)</span>
                )}
              </span>

              <span className="text-sm font-mono font-bold text-white/80">
                {entry.score.toLocaleString()}
              </span>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
