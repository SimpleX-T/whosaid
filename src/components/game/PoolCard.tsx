'use client'

import { useEffect, useState } from 'react'
import { motion } from 'motion/react'

interface PoolData {
  id: number
  contractId: number
  entryFee: string
  prizePool: string
  maxPlayers: number
  playerCount: number
  status: string
  startTime: string
  players: Array<{ fid: number; username: string | null; pfpUrl: string | null }>
}

interface PoolCardProps {
  pool: PoolData
  index: number
  onJoin: (pool: PoolData) => void
  onView: (pool: PoolData) => void
  hasJoined?: boolean
}

const CARD_GRADIENTS = [
  'from-violet-600/20 to-indigo-600/20',
  'from-teal-600/20 to-emerald-600/20',
  'from-pink-600/20 to-rose-600/20',
  'from-blue-600/20 to-cyan-600/20',
  'from-amber-600/20 to-orange-600/20',
]

const ACCENT_COLORS = [
  'from-violet-500 to-indigo-500',
  'from-teal-500 to-emerald-500',
  'from-pink-500 to-rose-500',
  'from-blue-500 to-cyan-500',
  'from-amber-500 to-orange-500',
]

export function PoolCard({ pool, index, onJoin, onView, hasJoined = false }: PoolCardProps) {
  const isOpen = pool.status === 'OPEN'
  const isFull = pool.playerCount >= pool.maxPlayers
  const [now, setNow] = useState(() => Date.now())
  const timeUntilMs = getTimeUntilMs(pool.startTime, now)
  const startsIn = timeUntilMs && timeUntilMs > 0 ? formatTimeUntil(timeUntilMs) : null
  const gradientIdx = index % CARD_GRADIENTS.length
  const fillPercent = (pool.playerCount / pool.maxPlayers) * 100
  const canJoin = isOpen && !isFull && (timeUntilMs === null || timeUntilMs > 0)

  useEffect(() => {
    if (!isOpen) return
    const interval = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(interval)
  }, [isOpen, pool.startTime])

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, type: 'spring', stiffness: 300, damping: 30 }}
      className={`
        relative overflow-hidden rounded-2xl
        bg-gradient-to-br ${CARD_GRADIENTS[gradientIdx]}
        border border-white/[0.06]
        backdrop-blur-sm
      `}
    >
      {/* Subtle top accent line */}
      <div className={`h-[2px] bg-gradient-to-r ${ACCENT_COLORS[gradientIdx]}`} />

      <div className="p-5">
        {/* Top row: status + prize */}
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center gap-2">
            <div
              className={`
                w-9 h-9 rounded-xl flex items-center justify-center text-base
                bg-gradient-to-br ${ACCENT_COLORS[gradientIdx]}
                shadow-lg shadow-black/20
              `}
            >
              {pool.status === 'OPEN' ? '🎮' : pool.status === 'STARTED' ? '⚡' : '🏆'}
            </div>
            <div>
              <div className="text-sm font-bold">Pool #{pool.id}</div>
              <span
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                  pool.status === 'OPEN'
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : pool.status === 'STARTED'
                      ? 'bg-amber-500/15 text-amber-400'
                      : 'bg-white/5 text-white/40'
                }`}
              >
                {pool.status === 'OPEN' ? 'Open' : pool.status === 'STARTED' ? 'Live' : 'Ended'}
              </span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xl font-black bg-gradient-to-r from-white to-white/70 text-gradient">
              {pool.prizePool || '0'}
            </div>
            <div className="text-[10px] text-white/30 font-medium">ETH Prize</div>
          </div>
        </div>

        {/* Info row */}
        <div className="flex items-center gap-4 mb-4">
          <div className="glass rounded-lg px-3 py-1.5 flex-1">
            <div className="text-[10px] text-white/35 mb-0.5">Entry</div>
            <div className="text-xs font-bold">{pool.entryFee} ETH</div>
          </div>
          <div className="glass rounded-lg px-3 py-1.5 flex-1">
            <div className="text-[10px] text-white/35 mb-0.5">Players</div>
            <div className="text-xs font-bold">
              {pool.playerCount}/{pool.maxPlayers}
            </div>
          </div>
          {isOpen && (
            <div className="glass rounded-lg px-3 py-1.5 flex-1">
              <div className="text-[10px] text-white/35 mb-0.5">Starts in</div>
              <div className="text-xs font-bold">
                {startsIn ?? 'Starting soon'}
              </div>
            </div>
          )}
        </div>

        {/* Player fill bar */}
        <div className="mb-4">
          <div className="h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${fillPercent}%` }}
              transition={{ delay: index * 0.08 + 0.3, duration: 0.6 }}
              className={`h-full rounded-full bg-gradient-to-r ${ACCENT_COLORS[gradientIdx]}`}
            />
          </div>
        </div>

        {/* Player avatars */}
        {pool.players.length > 0 && (
          <div className="flex items-center gap-2 mb-4">
            <div className="flex -space-x-2">
              {pool.players.slice(0, 5).map((player) => (
                <div
                  key={player.fid}
                  className="w-7 h-7 rounded-full border-2 border-[#08080d] overflow-hidden bg-white/10"
                >
                  {player.pfpUrl ? (
                    <img src={player.pfpUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[10px] text-white/40 font-bold">
                      ?
                    </div>
                  )}
                </div>
              ))}
            </div>
            {pool.playerCount > 5 && (
              <span className="text-[10px] text-white/30">+{pool.playerCount - 5} more</span>
            )}
          </div>
        )}

        {/* Action button */}
        {hasJoined && pool.status !== 'COMPLETED' ? (
          <button
            onClick={() => onView(pool)}
            className="w-full py-3 glass rounded-xl font-semibold text-sm text-white hover:bg-white/[0.08] transition-all active:scale-[0.98]"
          >
            Return to Game
          </button>
        ) : canJoin ? (
          <button
            onClick={() => onJoin(pool)}
            className={`
              w-full py-3 rounded-xl font-semibold text-sm text-white
              bg-gradient-to-r ${ACCENT_COLORS[gradientIdx]}
              hover:opacity-90 active:scale-[0.98] transition-all duration-200
              shadow-lg shadow-black/20
            `}
          >
            Join Pool
          </button>
        ) : isOpen && !isFull ? (
          <button
            disabled
            className="w-full py-3 bg-white/[0.03] rounded-xl font-semibold text-sm text-white/30 cursor-not-allowed"
          >
            Starting soon
          </button>
        ) : pool.status === 'STARTED' ? (
          <button
            onClick={() => onView(pool)}
            className="w-full py-3 glass rounded-xl font-semibold text-sm text-white hover:bg-white/[0.08] transition-all active:scale-[0.98]"
          >
            Watch Game
          </button>
        ) : pool.status === 'COMPLETED' ? (
          <button
            onClick={() => onView(pool)}
            className="w-full py-3 glass rounded-xl font-semibold text-sm text-white/60 hover:bg-white/[0.06] transition-all active:scale-[0.98]"
          >
            View Results
          </button>
        ) : (
          <button
            disabled
            className="w-full py-3 bg-white/[0.03] rounded-xl font-semibold text-sm text-white/20 cursor-not-allowed"
          >
            Pool Full
          </button>
        )}
      </div>
    </motion.div>
  )
}

function getTimeUntilMs(dateStr: string, nowMs: number): number | null {
  const target = new Date(dateStr).getTime()
  if (Number.isNaN(target)) return null
  return target - nowMs
}

function formatTimeUntil(diffMs: number): string {
  if (diffMs <= 0) return '0s'
  const minutes = Math.floor(diffMs / 60000)
  const seconds = Math.floor((diffMs % 60000) / 1000)
  if (minutes > 60) return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
  if (minutes > 0) return `${minutes}m ${seconds}s`
  return `${seconds}s`
}
