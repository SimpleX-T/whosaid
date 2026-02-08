import { NextResponse } from 'next/server'
import { prisma } from '~/lib/db'

/**
 * GET /api/game/pools - List all pools with their status.
 */
export async function GET() {
  try {
    const pools = await prisma.pool.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: {
        players: {
          select: {
            fid: true,
            username: true,
            pfpUrl: true,
          },
        },
        game: {
          select: {
            id: true,
            status: true,
            currentQuestion: true,
            totalQuestions: true,
          },
        },
      },
    })

    return NextResponse.json({
      pools: pools.map((pool) => ({
        id: pool.id,
        contractId: pool.contractId,
        entryFee: pool.entryFee,
        prizePool: pool.prizePool,
        maxPlayers: pool.maxPlayers,
        playerCount: pool.playerCount,
        status: pool.status,
        startTime: pool.startTime.toISOString(),
        players: pool.players,
        game: pool.game,
      })),
    })
  } catch (error) {
    console.error('[Pools] Error:', error)
    return NextResponse.json({ error: 'Failed to fetch pools' }, { status: 500 })
  }
}
