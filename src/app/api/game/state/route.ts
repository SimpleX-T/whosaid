import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '~/lib/db'

/**
 * GET /api/game/state?poolId=123 - Get current game state for a pool.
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
        players: {
          orderBy: { score: 'desc' },
          select: {
            fid: true,
            username: true,
            pfpUrl: true,
            score: true,
          },
        },
        game: {
          include: {
            questions: {
              orderBy: { questionNumber: 'desc' },
              take: 1,
              select: {
                id: true,
                questionNumber: true,
                text: true,
                options: true,
                correctAnswer: true,
                createdAt: true,
              },
            },
          },
        },
      },
    })

    if (!pool) {
      return NextResponse.json({ error: 'Pool not found' }, { status: 404 })
    }

    return NextResponse.json({
      pool: {
        id: pool.id,
        contractId: pool.contractId,
        entryFee: pool.entryFee,
        prizePool: pool.prizePool,
        maxPlayers: pool.maxPlayers,
        playerCount: pool.playerCount,
        status: pool.status,
        startTime: pool.startTime.toISOString(),
      },
      game: pool.game
        ? {
            id: pool.game.id,
            status: pool.game.status,
            currentQuestion: pool.game.currentQuestion,
            totalQuestions: pool.game.totalQuestions,
            latestQuestion: pool.game.questions[0] || null,
          }
        : null,
      leaderboard: pool.players,
    })
  } catch (error) {
    console.error('[Game State] Error:', error)
    return NextResponse.json({ error: 'Failed to fetch game state' }, { status: 500 })
  }
}
