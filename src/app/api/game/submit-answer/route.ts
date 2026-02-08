import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '~/lib/db'

/**
 * POST /api/game/submit-answer - Submit or update an answer to the current question.
 *
 * Players can change their answer until the question timer expires.
 * The latest answer is always used for scoring.
 *
 * Body: { poolId: number, fid: number, questionId: number, answer: string, timeElapsed: number }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { poolId, fid, questionId, answer, timeElapsed } = body

    if (!poolId || !fid || !questionId || !answer) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Find the player
    const player = await prisma.player.findUnique({
      where: { poolId_fid: { poolId, fid } },
    })

    if (!player) {
      return NextResponse.json(
        { error: 'Player not found in this pool' },
        { status: 404 }
      )
    }

    // Upsert answer — allows changing answer before time runs out
    const savedAnswer = await prisma.answer.upsert({
      where: {
        playerId_questionId: { playerId: player.id, questionId },
      },
      update: {
        answer,
        timeElapsed: Math.max(0, Math.min(timeElapsed || 5, 5)),
        isCorrect: false, // Reset — will be scored during reveal
        points: 0,
      },
      create: {
        playerId: player.id,
        questionId,
        answer,
        timeElapsed: Math.max(0, Math.min(timeElapsed || 5, 5)),
        isCorrect: false,
        points: 0,
      },
    })

    return NextResponse.json({
      success: true,
      answerId: savedAnswer.id,
    })
  } catch (error) {
    console.error('[Submit Answer] Error:', error)
    return NextResponse.json(
      { error: 'Failed to submit answer' },
      { status: 500 }
    )
  }
}
