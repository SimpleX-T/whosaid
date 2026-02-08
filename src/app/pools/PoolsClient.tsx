'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'motion/react'
import { useMiniApp } from '@neynar/react'
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from 'wagmi'
import { parseEther } from 'viem'
import { PoolCard } from '~/components/game/PoolCard'
import { KOL_GAME_POOL_ABI } from '~/lib/contracts/abi'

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

export default function PoolsClient() {
  const router = useRouter()
  const { context } = useMiniApp()
  const { address } = useAccount()
  const [pools, setPools] = useState<PoolData[]>([])
  const [loading, setLoading] = useState(true)
  const [joining, setJoining] = useState<number | null>(null)

  const { writeContract, data: txHash } = useWriteContract()
  const { isSuccess: txConfirmed } = useWaitForTransactionReceipt({ hash: txHash })

  const fid = context?.user?.fid ?? null
  const username = context?.user?.username ?? null
  const pfpUrl = context?.user?.pfpUrl ?? null

  const loadPools = useCallback(async () => {
    try {
      const res = await fetch('/api/game/pools')
      const data = await res.json()
      const now = Date.now()
      const joinablePools = (data.pools || []).filter((pool: PoolData) => {
        if (pool.status !== 'OPEN') return false
        if (pool.playerCount >= pool.maxPlayers) return false
        const startTimeMs = new Date(pool.startTime).getTime()
        return Number.isNaN(startTimeMs) ? true : startTimeMs > now
      })
      setPools(joinablePools)
    } catch (error) {
      console.error('Failed to load pools:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadPools()
    const interval = setInterval(loadPools, 10000)
    return () => clearInterval(interval)
  }, [loadPools])

  useEffect(() => {
    if (txConfirmed && joining !== null) {
      registerPlayer(joining)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [txConfirmed])

  const handleJoin = async (pool: PoolData) => {
    if (!address || !fid) {
      alert('Please connect your wallet first')
      return
    }

    const startTimeMs = new Date(pool.startTime).getTime()
    if (!Number.isNaN(startTimeMs) && startTimeMs <= Date.now()) {
      alert('This pool is starting now. Join the next one!')
      return
    }

    setJoining(pool.id)

    try {
      writeContract({
        address: process.env.NEXT_PUBLIC_CONTRACT_ADDRESS as `0x${string}`,
        abi: KOL_GAME_POOL_ABI,
        functionName: 'joinPool',
        args: [BigInt(pool.contractId), BigInt(fid)],
        value: parseEther(pool.entryFee),
      })
    } catch (error) {
      console.error('Failed to join pool:', error)
      setJoining(null)
    }
  }

  const registerPlayer = async (poolId: number) => {
    try {
      await fetch('/api/game/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ poolId, fid, address, username, pfpUrl }),
      })
      router.push(`/game/${poolId}`)
    } catch (error) {
      console.error('Failed to register player:', error)
    } finally {
      setJoining(null)
    }
  }

  const handleView = (pool: PoolData) => {
    if (pool.status === 'COMPLETED') {
      router.push(`/results/${pool.id}`)
    } else {
      router.push(`/game/${pool.id}`)
    }
  }

  return (
    <div className="min-h-screen bg-[#08080d] text-white relative overflow-hidden">
      {/* Background */}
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
            <h1 className="text-2xl font-black tracking-tight">Game Pools</h1>
            <p className="text-xs text-white/35 mt-0.5">
              Join a pool, guess the KOL, win ETH
            </p>
          </div>
          <button
            onClick={() => router.push('/')}
            className="glass rounded-xl px-3 py-2 text-xs text-white/50 hover:text-white/80 transition-colors"
          >
            ← Home
          </button>
        </motion.div>

        {/* Wallet warning */}
        {!address && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass rounded-2xl p-4 mb-6 border-amber-500/10"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl gradient-amber flex items-center justify-center text-sm">
                👛
              </div>
              <p className="text-sm text-amber-300/80">
                Connect your wallet to join pools and play!
              </p>
            </div>
          </motion.div>
        )}

        {/* Pools list */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24">
            <div className="spinner h-10 w-10 mb-4" />
            <p className="text-xs text-white/30">Loading pools...</p>
          </div>
        ) : pools.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-24"
          >
            <div className="w-20 h-20 rounded-2xl gradient-violet mx-auto mb-5 flex items-center justify-center text-3xl shadow-lg shadow-violet-600/20">
              🎮
            </div>
            <p className="text-white/50 font-medium mb-1">No pools available yet</p>
            <p className="text-white/25 text-sm">
              The autonomous agent will create one soon!
            </p>
          </motion.div>
        ) : (
          <div className="space-y-4">
            {pools.map((pool, i) => (
              <PoolCard
                key={pool.id}
                pool={pool}
                index={i}
                onJoin={handleJoin}
                onView={handleView}
                hasJoined={!!fid && pool.players.some((player) => player.fid === fid)}
              />
            ))}
          </div>
        )}

        {/* Joining overlay */}
        {joining !== null && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="glass-strong rounded-3xl p-8 text-center max-w-sm mx-4"
            >
              <div className="spinner h-10 w-10 mx-auto mb-5" />
              <p className="text-lg font-bold mb-1">Joining Pool...</p>
              <p className="text-sm text-white/40">
                Confirm the transaction in your wallet
              </p>
            </motion.div>
          </div>
        )}
      </div>
    </div>
  )
}
