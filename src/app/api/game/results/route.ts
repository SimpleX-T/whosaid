import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '~/lib/db'
import { toDecimalString } from '~/lib/utils'

/**
 * GET /api/game/results?poolId=123 - Get final results for a completed game.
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
          include: {
            answers: {
              include: {
                question: {
                  select: {
                    questionNumber: true,
                    text: true,
                    correctAnswer: true,
                  },
                },
              },
            },
          },
        },
        game: true,
      },
    })

    if (!pool) {
      return NextResponse.json({ error: 'Pool not found' }, { status: 404 })
    }

    // Calculate prize distribution
    const prizePool = parseFloat(pool.prizePool || '0')
    const platformFee = prizePool * 0.05
    const distributable = prizePool - platformFee

    const prizeShares = [0.5, 0.3, 0.2]
    const winners = pool.players.slice(0, 3).map((player, i) => ({
      fid: player.fid,
      username: player.username,
      pfpUrl: player.pfpUrl,
      score: player.score,
      prize: toDecimalString(distributable * (prizeShares[i] || 0)),
      correctAnswers: player.answers.filter((a) => a.isCorrect).length,
      totalAnswers: player.answers.length,
    }))

    return NextResponse.json({
      pool: {
        id: pool.id,
        entryFee: pool.entryFee,
        prizePool: pool.prizePool,
        status: pool.status,
        playerCount: pool.playerCount,
        prizeTxHash: pool.prizeTxHash || null,
        contractId: pool.contractId,
      },
      winners,
      allPlayers: pool.players.map((p) => ({
        fid: p.fid,
        username: p.username,
        pfpUrl: p.pfpUrl,
        score: p.score,
        rank: pool.players.indexOf(p) + 1,
      })),
    })
  } catch (error) {
    console.error('[Results] Error:', error)
    return NextResponse.json({ error: 'Failed to fetch results' }, { status: 500 })
  }
}
