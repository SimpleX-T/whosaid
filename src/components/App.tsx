'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'motion/react'
import { useMiniApp } from '@neynar/react'
import { sdk } from '@farcaster/miniapp-sdk'
import { useAccount, useConnect, type Connector } from 'wagmi'
import { APP_NAME } from '~/lib/constants'

// Keep Tab enum exported for backward compatibility with Footer component
export enum Tab {
  Home = 'home',
  Actions = 'actions',
  Context = 'context',
  Wallet = 'wallet',
}

export interface AppProps {
  title?: string
}

interface PoolSummary {
  id: number
  status: string
  playerCount: number
  maxPlayers: number
  entryFee: string
  prizePool: string
}

const SHOWCASE_KOLS = [
  { name: 'Vitalik', color: 'from-teal-400 to-emerald-500', rotation: -12, z: 1 },
  { name: 'Jesse', color: 'from-blue-500 to-indigo-600', rotation: -6, z: 2 },
  { name: '???', color: 'from-violet-500 to-purple-600', rotation: 0, z: 3 },
  { name: 'Dan', color: 'from-pink-500 to-rose-600', rotation: 6, z: 2 },
  { name: 'Linda', color: 'from-amber-400 to-orange-500', rotation: 12, z: 1 },
]

export default function App({ title: _title }: AppProps = { title: APP_NAME }) {
  const router = useRouter()
  const { isSDKLoaded, context } = useMiniApp()
  const { isConnected } = useAccount()
  const { connect, connectors } = useConnect()
  const didAutoConnect = useRef(false)
  const isInFarcaster = Boolean(context?.client || context?.user?.fid)
  const [activePools, setActivePools] = useState<PoolSummary[]>([])
  const [_loading, setLoading] = useState(true)

  const loadPools = useCallback(async () => {
    try {
      const res = await fetch('/api/game/pools')
      const data = await res.json()
      const now = Date.now()
      setActivePools(
        (data.pools || [])
          .filter((p: PoolSummary) => {
            if (p.status !== 'OPEN') return false
            if (p.playerCount >= p.maxPlayers) return false
            const startTimeMs = new Date(p.startTime).getTime()
            return Number.isNaN(startTimeMs) ? true : startTimeMs > now
          })
          .slice(0, 3)
      )
    } catch {
      // Silently fail
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadPools()
  }, [loadPools])

  useEffect(() => {
    if (!isSDKLoaded) return
    ;(async () => {
      try {
        await sdk.actions.ready()
      } catch {
        // Ignore to avoid blocking render if SDK isn't ready
      }
    })()
  }, [isSDKLoaded])

  useEffect(() => {
    if (!isSDKLoaded || isConnected || didAutoConnect.current) return
    if (!isInFarcaster) return
    const farcasterConnector =
      connectors.find(
        (connector) =>
          connector.id === 'farcasterFrame' ||
          connector.name.toLowerCase().includes('farcaster')
      ) ?? connectors[0]
    if (!farcasterConnector) return
    didAutoConnect.current = true
    try {
      connect({ connector: farcasterConnector })
    } catch {
      // Ignore: connection failures shouldn't block UI
    }
  }, [isSDKLoaded, isConnected, connectors, connect, isInFarcaster])

  const getConnector = useCallback(
    (predicate: (connector: Connector) => boolean) =>
      connectors.find(predicate),
    [connectors]
  )

  const coinbaseConnector = getConnector(
    (connector) =>
      connector.id === 'coinbaseWallet' ||
      connector.name.toLowerCase().includes('coinbase')
  )
  const metaMaskConnector = getConnector(
    (connector) =>
      connector.id === 'metaMask' ||
      connector.name.toLowerCase().includes('metamask')
  )

  if (!isSDKLoaded) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#08080d]">
        <div className="text-center">
          <div className="spinner h-10 w-10 mx-auto mb-4" />
          <p className="text-white/40 text-sm">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div
      className="min-h-screen bg-[#08080d] text-white relative overflow-hidden"
      style={{
        paddingTop: context?.client.safeAreaInsets?.top ?? 0,
        paddingBottom: context?.client.safeAreaInsets?.bottom ?? 0,
        paddingLeft: context?.client.safeAreaInsets?.left ?? 0,
        paddingRight: context?.client.safeAreaInsets?.right ?? 0,
      }}
    >
      {/* ── Background layers ── */}
      <div className="absolute inset-0 bg-grid pointer-events-none" />
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[700px] h-[500px] bg-violet-600/15 rounded-full blur-[140px]" />
        <div className="absolute bottom-0 -right-20 w-[400px] h-[400px] bg-teal-500/8 rounded-full blur-[100px]" />
        <div className="absolute top-1/3 -left-20 w-[300px] h-[300px] bg-pink-500/6 rounded-full blur-[90px]" />
      </div>

      <div className="relative z-10 max-w-md mx-auto px-5">
        {/* ── Top bar ── */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex items-center justify-between py-4"
        >
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg gradient-violet flex items-center justify-center text-sm">
              🎭
            </div>
            <span className="text-sm font-bold tracking-tight">WhoSaid</span>
          </div>
          <div className="flex items-center gap-2">
            {isConnected && (
              <div className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            )}
            <div className="glass rounded-full px-3 py-1.5">
              <span className="text-xs text-white/60">
                {isConnected ? 'Connected' : 'Not connected'}
              </span>
            </div>
          </div>
        </motion.div>

        {/* ── Badge ── */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.15 }}
          className="flex justify-center mt-4 mb-5"
        >
          <div className="glass rounded-full px-4 py-1.5 flex items-center gap-2">
            <span className="text-xs">🏆</span>
            <span className="text-xs text-white/50">Autonomous AI Game</span>
            <span className="text-xs text-white/25">—</span>
            <span className="text-xs text-violet-400 font-medium">On Base</span>
          </div>
        </motion.div>

        {/* ── Hero heading ── */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.6 }}
          className="text-center mb-3"
        >
          <h1 className="text-[2.5rem] leading-[1.1] font-black tracking-tight">
            Guess the
            <br />
            <span className="bg-gradient-to-r from-violet-400 via-purple-400 to-pink-400 text-gradient">
              Farcaster KOL
            </span>
          </h1>
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.35 }}
          className="text-center text-sm text-white/40 max-w-[280px] mx-auto leading-relaxed mb-8"
        >
          AI generates KOL impersonations. Guess who said it.
          Compete for ETH prizes on Base.
        </motion.p>

        {/* ── Fanned showcase cards ── */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.7 }}
          className="relative flex justify-center items-end h-[200px] mb-10"
        >
          {SHOWCASE_KOLS.map((kol, i) => (
            <motion.div
              key={kol.name}
              initial={{ opacity: 0, y: 40, rotate: 0 }}
              animate={{ opacity: 1, y: 0, rotate: kol.rotation }}
              transition={{ delay: 0.5 + i * 0.08, type: 'spring', stiffness: 200, damping: 20 }}
              className={`
                absolute w-[120px] h-[160px] rounded-2xl bg-gradient-to-br ${kol.color}
                flex flex-col items-center justify-end pb-4
                shadow-2xl shadow-black/40
                border border-white/10
              `}
              style={{
                zIndex: kol.z,
                transformOrigin: 'bottom center',
              }}
            >
              {/* Card inner content */}
              <div className="absolute top-3 right-3 glass rounded-full px-1.5 py-0.5">
                <span className="text-[10px] font-bold text-white/90">4.{8 - i}</span>
              </div>
              <div className="w-12 h-12 rounded-full bg-white/20 mb-2 flex items-center justify-center text-lg backdrop-blur-sm">
                {kol.name === '???' ? '🎭' : kol.name.charAt(0)}
              </div>
              <span className="text-xs font-bold text-white">{kol.name}</span>
              <span className="text-[10px] text-white/60">KOL</span>
            </motion.div>
          ))}
        </motion.div>

        {/* ── How it works pills ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="flex justify-center gap-2 mb-8 flex-wrap"
        >
          {[
            { icon: '🤖', text: 'AI Generates Quotes' },
            { icon: '🧠', text: 'You Guess' },
            { icon: '💰', text: 'Win ETH' },
          ].map((step, i) => (
            <div
              key={i}
              className="glass rounded-full px-3.5 py-2 flex items-center gap-1.5"
            >
              <span className="text-sm">{step.icon}</span>
              <span className="text-[11px] font-medium text-white/70">{step.text}</span>
            </div>
          ))}
        </motion.div>

        {/* ── Active pools ── */}
        {activePools.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
            className="mb-8"
          >
            <div className="flex justify-between items-center mb-3 px-1">
              <h2 className="text-xs font-semibold text-white/40 uppercase tracking-wider">
                Live Pools
              </h2>
              <button
                onClick={() => router.push('/pools')}
                className="text-xs text-violet-400 hover:text-violet-300 transition-colors"
              >
                View all →
              </button>
            </div>
            <div className="space-y-2">
              {activePools.map((pool, i) => (
                <motion.button
                  key={pool.id}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.75 + i * 0.06 }}
                  onClick={() =>
                    pool.status === 'STARTED'
                      ? router.push(`/game/${pool.id}`)
                      : router.push('/pools')
                  }
                  className="w-full glass rounded-2xl p-4 flex justify-between items-center hover:bg-white/[0.06] transition-all text-left group"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${
                        pool.status === 'OPEN' ? 'gradient-teal' : 'gradient-amber'
                      }`}
                    >
                      {pool.status === 'OPEN' ? '🎮' : '⚡'}
                    </div>
                    <div>
                      <div className="text-sm font-semibold group-hover:text-white transition-colors">
                        Pool #{pool.id}
                        <span
                          className={`ml-2 text-[10px] px-2 py-0.5 rounded-full font-medium ${
                            pool.status === 'OPEN'
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : 'bg-amber-500/15 text-amber-400'
                          }`}
                        >
                          {pool.status === 'OPEN' ? 'Open' : 'Live'}
                        </span>
                      </div>
                      <div className="text-[11px] text-white/35 mt-0.5">
                        {pool.playerCount}/{pool.maxPlayers} players &middot;{' '}
                        {pool.entryFee} ETH
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold bg-gradient-to-r from-violet-300 to-pink-300 text-gradient">
                      {pool.prizePool} ETH
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}

        {/* ── CTA ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="space-y-3 pb-8"
        >
          <button
            onClick={() => router.push('/pools')}
            className="w-full py-4 rounded-2xl font-bold text-lg text-white transition-all duration-300 bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 hover:from-violet-500 hover:via-purple-500 hover:to-indigo-500 shadow-lg shadow-violet-600/25 hover:shadow-violet-500/35 active:scale-[0.98]"
          >
            Play Now
          </button>

          <button
            onClick={() => router.push('/history')}
            className="w-full py-3.5 rounded-2xl font-semibold text-sm text-white/70 transition-all duration-300 glass hover:bg-white/[0.08] border border-white/5"
          >
            📊 Game History
          </button>

          {!isConnected && (
            <p className="text-center text-[11px] text-white/25">
              Connect your wallet to join pools and compete
            </p>
          )}

          {!isConnected && !isInFarcaster && (
            <div className="space-y-2">
              {coinbaseConnector && (
                <button
                  onClick={() => connect({ connector: coinbaseConnector })}
                  className="w-full py-3 rounded-2xl font-semibold text-sm text-white transition-all duration-300 bg-white/10 hover:bg-white/15 border border-white/10"
                >
                  Connect Coinbase Wallet
                </button>
              )}
              {metaMaskConnector && (
                <button
                  onClick={() => connect({ connector: metaMaskConnector })}
                  className="w-full py-3 rounded-2xl font-semibold text-sm text-white transition-all duration-300 bg-white/10 hover:bg-white/15 border border-white/10"
                >
                  Connect MetaMask
                </button>
              )}
            </div>
          )}
        </motion.div>

        {/* ── Bottom stats row ── */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="pb-6"
        >
          <div className="glass rounded-2xl p-4 flex justify-around">
            {[
              { icon: '🤖', label: 'Autonomous', sub: 'Agent' },
              { icon: '⛓️', label: 'On Base', sub: 'L2' },
              { icon: '⚡', label: 'Real-time', sub: 'PvP' },
              { icon: '🔐', label: 'Onchain', sub: 'Prizes' },
            ].map((item, i) => (
              <div key={i} className="text-center">
                <div className="text-lg mb-0.5">{item.icon}</div>
                <div className="text-[10px] font-semibold text-white/50">{item.label}</div>
                <div className="text-[9px] text-white/25">{item.sub}</div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  )
}
