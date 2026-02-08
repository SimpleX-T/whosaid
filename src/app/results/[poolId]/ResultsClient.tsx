'use client'

import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { useMiniApp } from '@neynar/react'

interface Winner {
  fid: number
  username: string | null
  pfpUrl: string | null
  score: number
  prize: string
  correctAnswers: number
  totalAnswers: number
}

interface ResultsData {
  pool: {
    id: number
    entryFee: string
    prizePool: string
    status: string
    playerCount: number
  }
  winners: Winner[]
  allPlayers: Array<{
    fid: number
    username: string | null
    pfpUrl: string | null
    score: number
    rank: number
  }>
}

const PODIUM_GRADIENTS = [
  'from-amber-400 to-yellow-500',   // 1st - Gold
  'from-slate-300 to-gray-400',      // 2nd - Silver
  'from-amber-600 to-orange-700',    // 3rd - Bronze
]

export default function ResultsClient({ poolId }: { poolId: number }) {
  const { context } = useMiniApp()
  const fid = context?.user?.fid ?? null
  const [data, setData] = useState<ResultsData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`/api/game/results?poolId=${poolId}`)
      .then((res) => res.json())
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [poolId])

  if (loading) {
    return (
      <div className="min-h-screen bg-[#08080d] text-white flex items-center justify-center">
        <div className="spinner h-10 w-10" />
      </div>
    )
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[#08080d] text-white flex items-center justify-center">
        <p className="text-white/40">Results not available yet.</p>
      </div>
    )
  }

  const medals = ['🥇', '🥈', '🥉']

  return (
    <div className="min-h-screen bg-[#08080d] text-white relative overflow-hidden">
      <div className="absolute inset-0 bg-grid pointer-events-none" />
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-amber-500/8 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-violet-500/6 rounded-full blur-[100px]" />
      </div>

      <div className="relative z-10 max-w-md mx-auto px-5 py-8">
        {/* Trophy header */}
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 200 }}
          className="text-center mb-8"
        >
          <div className="w-24 h-24 rounded-3xl gradient-amber mx-auto mb-5 flex items-center justify-center text-5xl shadow-xl shadow-amber-500/20">
            🏆
          </div>
          <h1 className="text-3xl font-black tracking-tight mb-2">Game Results</h1>
          <div className="glass rounded-full px-4 py-1.5 inline-flex items-center gap-2">
            <span className="text-xs text-white/30">Pool #{poolId}</span>
            <span className="text-white/15">&middot;</span>
            <span className="text-xs text-white/30">{data.pool.playerCount} players</span>
            <span className="text-white/15">&middot;</span>
            <span className="text-xs font-bold bg-gradient-to-r from-violet-300 to-pink-300 text-gradient">
              {data.pool.prizePool} ETH
            </span>
          </div>
        </motion.div>

        {/* Winners podium */}
        <div className="space-y-3 mb-8">
          {data.winners.map((winner, i) => {
            const isCurrentUser = winner.fid === fid
            return (
              <motion.div
                key={winner.fid}
                initial={{ opacity: 0, x: -24 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 + i * 0.12, type: 'spring', stiffness: 250 }}
                className={`
                  relative overflow-hidden rounded-2xl
                  ${isCurrentUser ? 'ring-1 ring-violet-500/30' : ''}
                `}
              >
                {/* Top gradient accent */}
                <div className={`h-[2px] bg-gradient-to-r ${PODIUM_GRADIENTS[i]}`} />

                <div className="glass-strong p-4">
                  <div className="flex items-center gap-3.5">
                    <span className="text-3xl flex-shrink-0">{medals[i]}</span>

                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-white/[0.06] flex-shrink-0 border border-white/[0.06]">
                      {winner.pfpUrl ? (
                        <img src={winner.pfpUrl} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-white/30 text-lg font-bold">
                          ?
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-white truncate">
                        @{winner.username || `FID:${winner.fid}`}
                        {isCurrentUser && (
                          <span className="text-violet-400 text-[10px] ml-1.5">(you)</span>
                        )}
                      </div>
                      <div className="text-[11px] text-white/30 mt-0.5">
                        {winner.correctAnswers}/{winner.totalAnswers} correct &middot;{' '}
                        {winner.score.toLocaleString()} pts
                      </div>
                    </div>

                    <div className="text-right flex-shrink-0">
                      <div className="text-lg font-black bg-gradient-to-r from-emerald-400 to-teal-300 text-gradient">
                        {winner.prize}
                      </div>
                      <div className="text-[10px] text-white/20 font-medium">ETH</div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>

        {/* All players */}
        {data.allPlayers.length > 3 && (
          <div className="mb-8">
            <h3 className="text-[10px] font-bold text-white/30 uppercase tracking-widest mb-2 px-1">
              All Players
            </h3>
            <div className="glass rounded-2xl overflow-hidden divide-y divide-white/[0.04]">
              {data.allPlayers.slice(3).map((player) => (
                <div
                  key={player.fid}
                  className={`flex items-center gap-2.5 py-2.5 px-3.5 ${
                    player.fid === fid ? 'bg-violet-500/8' : ''
                  }`}
                >
                  <span className="text-xs text-white/20 w-5 text-center font-mono">
                    {player.rank}
                  </span>
                  <div className="w-6 h-6 rounded-lg overflow-hidden bg-white/[0.06]">
                    {player.pfpUrl ? (
                      <img src={player.pfpUrl} alt="" className="w-full h-full object-cover" />
                    ) : null}
                  </div>
                  <span className="text-sm text-white/50 flex-1 truncate">
                    @{player.username || `FID:${player.fid}`}
                  </span>
                  <span className="text-sm font-mono font-bold text-white/70">
                    {player.score.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Play again */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
        >
          <a
            href="/pools"
            className="block w-full py-3.5 rounded-2xl font-bold text-white text-center transition-all duration-300 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 shadow-lg shadow-violet-600/20 active:scale-[0.98]"
          >
            Play Again
          </a>
        </motion.div>
      </div>
    </div>
  )
}
