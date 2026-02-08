import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '~/lib/db'

/**
 * GET /api/admin/settings — Returns platform configuration overview
 * POST /api/admin/settings — Updates platform settings (game parameters)
 */

interface PlatformConfig {
  // Game parameters (stored in-memory for now; could be moved to DB)
  questionTimeLimit: number
  revealDuration: number
  totalQuestions: number
  platformFeePercent: number
  // External services status
  services: {
    database: boolean
    gemini: boolean
    neynar: boolean
    pusher: boolean
    contract: boolean
  }
  // DB stats
  dbStats: {
    totalPools: number
    totalGames: number
    totalPlayers: number
    totalKOLs: number
    totalQuestions: number
    totalAnswers: number
  }
}

function isPlaceholder(val: string | undefined): boolean {
  if (!val) return true
  return val.includes('placeholder') || val.includes('-key') || val.includes('-id') || val.includes('-secret') || val.includes('-uuid') || val.length < 8
}

export async function GET() {
  try {
    // Check service connectivity
    const [poolCount, gameCount, playerCount, kolCount, questionCount, answerCount] =
      await Promise.all([
        prisma.pool.count(),
        prisma.game.count(),
        prisma.player.count(),
        prisma.kOL.count(),
        prisma.question.count(),
        prisma.answer.count(),
      ])

    const config: PlatformConfig = {
      questionTimeLimit: 15,
      revealDuration: 3,
      totalQuestions: 10,
      platformFeePercent: 5,
      services: {
        database: true, // If we got here, DB is working
        gemini: !isPlaceholder(process.env.GEMINI_API_KEY),
        neynar: !isPlaceholder(process.env.NEYNAR_API_KEY),
        pusher: !isPlaceholder(process.env.PUSHER_SECRET),
        contract: Boolean(
          process.env.NEXT_PUBLIC_CONTRACT_ADDRESS &&
            process.env.AGENT_PRIVATE_KEY
        ),
      },
      dbStats: {
        totalPools: poolCount,
        totalGames: gameCount,
        totalPlayers: playerCount,
        totalKOLs: kolCount,
        totalQuestions: questionCount,
        totalAnswers: answerCount,
      },
    }

    return NextResponse.json(config)
  } catch (error) {
    console.error('[Admin Settings] Error:', error)
    return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500 })
  }
}

/**
 * POST /api/admin/settings/reset-kols — triggers re-seed (placeholder)
 * POST body: { action: "purge_finished" } — removes finished game data older than 30 days
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { action } = body

    if (action === 'purge_finished') {
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)

      // Delete old answers, then old games, then old pools
      const oldPools = await prisma.pool.findMany({
        where: {
          status: 'COMPLETED',
          updatedAt: { lt: thirtyDaysAgo },
        },
        select: { id: true },
      })

      const poolIds = oldPools.map((p) => p.id)

      if (poolIds.length > 0) {
        // Delete answers for players in those pools
        const playerIds = await prisma.player.findMany({
          where: { poolId: { in: poolIds } },
          select: { id: true },
        })
        await prisma.answer.deleteMany({
          where: { playerId: { in: playerIds.map((p) => p.id) } },
        })

        // Delete questions for games in those pools
        const gameIds = await prisma.game.findMany({
          where: { poolId: { in: poolIds } },
          select: { id: true },
        })
        await prisma.question.deleteMany({
          where: { gameId: { in: gameIds.map((g) => g.id) } },
        })

        // Delete players, games, pools
        await prisma.player.deleteMany({ where: { poolId: { in: poolIds } } })
        await prisma.game.deleteMany({ where: { poolId: { in: poolIds } } })
        await prisma.pool.deleteMany({ where: { id: { in: poolIds } } })

        return NextResponse.json({
          success: true,
          purged: poolIds.length,
          message: `Purged ${poolIds.length} completed pools older than 30 days`,
        })
      }

      return NextResponse.json({
        success: true,
        purged: 0,
        message: 'No old completed pools to purge',
      })
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  } catch (error) {
    console.error('[Admin Settings] POST Error:', error)
    return NextResponse.json({ error: 'Failed to perform action' }, { status: 500 })
  }
}
