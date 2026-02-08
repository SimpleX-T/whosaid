import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '~/lib/db'
import { GameMasterAgent } from '~/lib/agent/gamemaster'
import { formatEther, parseEther } from 'viem'

const agent = new GameMasterAgent()

/**
 * POST /api/game/claim-prize
 *
 * Triggers on-chain prize distribution for a finished game.
 * Any winner (top 3) can trigger this; prizes go to all winners at once.
 *
 * Body: { poolId: number, fid: number }
 */
export async function POST(request: NextRequest) {
  try {
    const { poolId, fid } = await request.json()

    if (!poolId || !fid) {
      return NextResponse.json({ error: 'Missing poolId or fid' }, { status: 400 })
    }

    // Check pool exists
    const pool = await prisma.pool.findUnique({
      where: { id: poolId },
      include: {
        players: { orderBy: { score: 'desc' } },
        game: true,
      },
    })

    if (!pool) {
      return NextResponse.json({ error: 'Pool not found' }, { status: 404 })
    }

    // If already distributed, return the tx hash
    if (pool.prizeTxHash) {
      const winners = computeWinners(pool)
      return NextResponse.json({
        status: 'distributed',
        txHash: pool.prizeTxHash,
        explorerUrl: `https://basescan.org/tx/${pool.prizeTxHash}`,
        winners,
      })
    }

    // Check game is finished
    if (pool.game?.status !== 'FINISHED' && pool.status !== 'COMPLETED') {
      return NextResponse.json(
        { error: 'Game is not finished yet. Prizes can only be claimed after the game ends.' },
        { status: 400 }
      )
    }

    // Check caller is a winner (top 3)
    const top3 = pool.players.slice(0, 3)
    const isWinner = top3.some((p) => p.fid === fid)

    if (!isWinner) {
      return NextResponse.json(
        { error: 'Only top 3 winners can trigger prize distribution' },
        { status: 403 }
      )
    }

    // Check there's actually a prize pool
    const prizePoolWei = parseEther(pool.prizePool || '0')
    if (prizePoolWei === 0n) {
      return NextResponse.json(
        { error: 'No prize pool to distribute (free game)' },
        { status: 400 }
      )
    }

    // Trigger distribution
    const txHash = await agent.distributePrizesForPool(poolId)
    const winners = computeWinners(pool)

    return NextResponse.json({
      status: 'distributed',
      txHash,
      explorerUrl: `https://basescan.org/tx/${txHash}`,
      winners,
    })
  } catch (error) {
    console.error('[Claim Prize] Error:', error)
    const message = error instanceof Error ? error.message : 'Failed to distribute prizes'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

/**
 * GET /api/game/claim-prize?poolId=123
 *
 * Check prize distribution status for a pool.
 */
export async function GET(request: NextRequest) {
  const poolId = request.nextUrl.searchParams.get('poolId')

  if (!poolId) {
    return NextResponse.json({ error: 'Missing poolId' }, { status: 400 })
  }

  try {
    const pool = await prisma.pool.findUnique({
      where: { id: parseInt(poolId) },
      include: {
        players: { orderBy: { score: 'desc' } },
        game: true,
      },
    })

    if (!pool) {
      return NextResponse.json({ error: 'Pool not found' }, { status: 404 })
    }

    const gameFinished = pool.game?.status === 'FINISHED' || pool.status === 'COMPLETED'
    const winners = computeWinners(pool)

    return NextResponse.json({
      poolId: pool.id,
      gameFinished,
      prizePool: pool.prizePool,
      distributed: Boolean(pool.prizeTxHash),
      txHash: pool.prizeTxHash || null,
      explorerUrl: pool.prizeTxHash ? `https://basescan.org/tx/${pool.prizeTxHash}` : null,
      winners,
    })
  } catch (error) {
    console.error('[Claim Prize] GET Error:', error)
    return NextResponse.json({ error: 'Failed to check prize status' }, { status: 500 })
  }
}

// Helper to compute winner prizes (matches agent logic)
function computeWinners(pool: {
  prizePool: string
  players: Array<{ fid: number; username: string | null; address: string; score: number; pfpUrl: string | null }>
}) {
  const prizePoolWei = parseEther(pool.prizePool || '0')
  const platformAmount = (prizePoolWei * 5n) / 100n
  const distributable = prizePoolWei - platformAmount

  const prizeShares = [50n, 30n, 20n]
  const top3 = pool.players.slice(0, Math.min(3, pool.players.length))

  return top3.map((player, i) => {
    const share = prizeShares[i] || 0n
    const prize = distributable > 0n ? (distributable * share) / 100n : 0n

    return {
      rank: i + 1,
      fid: player.fid,
      username: player.username,
      pfpUrl: player.pfpUrl,
      address: player.address,
      score: player.score,
      prize: formatEther(prize),
    }
  })
}
