import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '~/lib/db'

/**
 * GET /api/game/history?fid=123
 *
 * Returns a player's full game history: every pool they played in,
 * their score, rank, correct answers, and whether the pool is finished.
 */
export async function GET(request: NextRequest) {
  const fid = request.nextUrl.searchParams.get('fid')

  if (!fid) {
    return NextResponse.json({ error: 'Missing fid' }, { status: 400 })
  }

  const fidNum = parseInt(fid)

  try {
    // Get all Player records for this fid, with pool + answer data
    const entries = await prisma.player.findMany({
      where: { fid: fidNum },
      orderBy: { pool: { createdAt: 'desc' } },
      include: {
        pool: {
          select: {
            id: true,
            status: true,
            entryFee: true,
            prizePool: true,
            playerCount: true,
            maxPlayers: true,
            startTime: true,
            createdAt: true,
          },
        },
        answers: {
          select: {
            isCorrect: true,
            points: true,
            timeElapsed: true,
          },
        },
      },
    })

    // For each game, compute rank by fetching all players for that pool
    const games = await Promise.all(
      entries.map(async (entry) => {
        // Get all players in this pool to compute rank
        const allPlayers = await prisma.player.findMany({
          where: { poolId: entry.poolId },
          orderBy: { score: 'desc' },
          select: { fid: true, score: true },
        })

        const rank = allPlayers.findIndex((p) => p.fid === fidNum) + 1
        const correctAnswers = entry.answers.filter((a) => a.isCorrect).length
        const totalAnswered = entry.answers.length
        const totalPoints = entry.answers.reduce((sum, a) => sum + a.points, 0)
        const avgTime =
          totalAnswered > 0
            ? entry.answers.reduce((sum, a) => sum + a.timeElapsed, 0) / totalAnswered
            : 0

        return {
          poolId: entry.pool.id,
          poolStatus: entry.pool.status,
          entryFee: entry.pool.entryFee,
          prizePool: entry.pool.prizePool,
          playerCount: entry.pool.playerCount,
          maxPlayers: entry.pool.maxPlayers,
          startTime: entry.pool.startTime.toISOString(),
          playedAt: entry.pool.createdAt.toISOString(),
          score: entry.score,
          rank,
          totalPlayers: allPlayers.length,
          correctAnswers,
          totalAnswered,
          totalPoints,
          avgResponseTime: Math.round(avgTime * 10) / 10,
        }
      })
    )

    // Aggregate stats
    const completedGames = games.filter((g) => g.poolStatus === 'COMPLETED')
    const totalGames = games.length
    const totalScore = games.reduce((sum, g) => sum + g.score, 0)
    const totalCorrect = games.reduce((sum, g) => sum + g.correctAnswers, 0)
    const totalAnswered = games.reduce((sum, g) => sum + g.totalAnswered, 0)
    const wins = completedGames.filter((g) => g.rank === 1).length
    const top3 = completedGames.filter((g) => g.rank <= 3).length
    const accuracy = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0

    return NextResponse.json({
      fid: fidNum,
      stats: {
        totalGames,
        completedGames: completedGames.length,
        totalScore,
        wins,
        top3Finishes: top3,
        accuracy,
        totalCorrect,
        totalAnswered,
      },
      games,
    })
  } catch (error) {
    console.error('[Game History] Error:', error)
    return NextResponse.json({ error: 'Failed to fetch game history' }, { status: 500 })
  }
}
