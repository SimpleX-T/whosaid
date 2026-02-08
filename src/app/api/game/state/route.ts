import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '~/lib/db'
import {
  GameMasterAgent,
  QUESTION_TIME_LIMIT,
  REVEAL_DURATION,
  QUESTION_CYCLE,
} from '~/lib/agent/gamemaster'

/**
 * GET /api/game/state?poolId=123
 *
 * Game driver. All questions are pre-generated at game start.
 * This endpoint uses deterministic timing to decide which question is active:
 *
 *   Question N (0-indexed):
 *     answer phase:  gameStart + N * CYCLE  ..  gameStart + N * CYCLE + TIME_LIMIT
 *     reveal phase:  gameStart + N * CYCLE + TIME_LIMIT  ..  gameStart + (N+1) * CYCLE
 */
export async function GET(request: NextRequest) {
  const poolId = request.nextUrl.searchParams.get('poolId')

  if (!poolId) {
    return NextResponse.json({ error: 'Missing poolId' }, { status: 400 })
  }

  const poolIdNum = parseInt(poolId)

  try {
    const agent = new GameMasterAgent()

    // 1. Start ready pools (transitions OPEN -> STARTED, pre-generates questions)
    await agent.startReadyPools()

    // 2. Finish completed games
    await agent.progressActiveGames()

    // 3. Fetch pool with game and ALL pre-generated questions
    const pool = await prisma.pool.findUnique({
      where: { id: poolIdNum },
      include: {
        players: {
          orderBy: { score: 'desc' },
          select: { fid: true, username: true, pfpUrl: true, score: true, isAgent: true },
        },
        game: {
          include: {
            questions: {
              orderBy: { questionNumber: 'asc' },
              select: {
                id: true,
                questionNumber: true,
                text: true,
                options: true,
                correctAnswer: true,
                correctKOLFid: true,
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

    const leaderboard = pool.players

    // 4. Determine game phase
    let gamePhase: 'lobby' | 'question' | 'revealing' | 'finished' = 'lobby'
    let questionData = null
    let revealData = null
    let countdown: number | null = null

    if (pool.status === 'OPEN') {
      gamePhase = 'lobby'
      const diffMs = pool.startTime.getTime() - Date.now()
      countdown = Math.max(0, Math.floor(diffMs / 1000))
    } else if (pool.status === 'COMPLETED') {
      gamePhase = 'finished'
    } else if (pool.game) {
      const game = pool.game
      const questions = game.questions

      if (game.status === 'FINISHED') {
        gamePhase = 'finished'
      } else if (questions.length === 0) {
        // Questions still being generated (first poll after start)
        gamePhase = 'lobby'
      } else {
        // Deterministic timing from first question's createdAt
        const gameStartMs = questions[0].createdAt.getTime()
        const elapsedMs = Date.now() - gameStartMs
        const elapsedSeconds = elapsedMs / 1000

        // Which question cycle are we in? (0-indexed)
        const currentIndex = Math.floor(elapsedSeconds / QUESTION_CYCLE)

        if (currentIndex >= game.totalQuestions) {
          // All cycles done -> finished
          gamePhase = 'finished'
        } else {
          const question = questions[currentIndex]
          if (!question) {
            // Question not generated yet (partial pre-generation)
            gamePhase = 'lobby'
          } else {
            const elapsedInCycle = elapsedSeconds - currentIndex * QUESTION_CYCLE

            if (elapsedInCycle < QUESTION_TIME_LIMIT) {
              // ---- ANSWER PHASE ----
              gamePhase = 'question'
              questionData = {
                id: question.id,
                questionNumber: question.questionNumber,
                totalQuestions: game.totalQuestions,
                text: question.text,
                options: question.options,
                remainingTime: Math.max(0, Math.round((QUESTION_TIME_LIMIT - elapsedInCycle) * 10) / 10),
                timeLimit: QUESTION_TIME_LIMIT,
              }
            } else {
              // ---- REVEAL PHASE ----
              gamePhase = 'revealing'

              const correctKOL = await getCorrectKOL(question.correctKOLFid)
              const updatedLeaderboard = await agent.revealAnswer(
                pool.id,
                question.id,
                question.correctAnswer,
                correctKOL
              )

              revealData = {
                questionId: question.id,
                questionNumber: question.questionNumber,
                totalQuestions: game.totalQuestions,
                correctAnswer: question.correctAnswer,
                correctKOL,
                leaderboard: updatedLeaderboard,
              }
            }
          }
        }
      }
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
      gamePhase,
      question: questionData,
      reveal: revealData,
      leaderboard,
      countdown,
      error: agent.lastError,
    })
  } catch (error) {
    console.error('[Game State] Error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch game state' },
      { status: 500 }
    )
  }
}

async function getCorrectKOL(fid: number) {
  const kol = await prisma.kOL.findUnique({ where: { fid } })
  return {
    fid,
    username: kol?.username ?? 'unknown',
    displayName: kol?.displayName ?? 'Unknown',
    pfpUrl: kol?.pfpUrl ?? null,
  }
}
