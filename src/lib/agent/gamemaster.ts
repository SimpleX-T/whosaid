import { createPublicClient, createWalletClient, http, parseEther, formatEther } from 'viem'
import { base } from 'viem/chains'
import { privateKeyToAccount } from 'viem/accounts'
import { prisma } from '~/lib/db'
import { getPusherServer } from '~/lib/pusher'
import { QuestionGenerator } from './question-generator'
import { AnswerMatcher, calculatePoints } from './answer-matcher'
import { KOL_GAME_POOL_ABI } from '~/lib/contracts/abi'

/** How long players have to answer each question (seconds) */
export const QUESTION_TIME_LIMIT = 15

/** How long the reveal screen is shown before the next question (seconds) */
export const REVEAL_DURATION = 3

/** Total cycle per question = QUESTION_TIME_LIMIT + REVEAL_DURATION */
export const QUESTION_CYCLE = QUESTION_TIME_LIMIT + REVEAL_DURATION

/**
 * GameMasterAgent is the autonomous agent that:
 * - Creates pools on a schedule
 * - Starts games when pools are ready
 * - Generates questions using AI
 * - Scores answers
 * - Distributes prizes via smart contract
 * - Posts updates to Farcaster
 *
 * The game loop is driven by client polling /api/game/state.
 * Each poll call can trigger state transitions based on elapsed time.
 */
export class GameMasterAgent {
  private questionGenerator: QuestionGenerator
  private answerMatcher: AnswerMatcher
  private contractAddress: `0x${string}`

  constructor() {
    this.questionGenerator = new QuestionGenerator()
    this.answerMatcher = new AnswerMatcher()
    this.contractAddress = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS as `0x${string}`
  }

  private getAccount() {
    return privateKeyToAccount(process.env.AGENT_PRIVATE_KEY as `0x${string}`)
  }

  private getPublicClient() {
    return createPublicClient({
      chain: base,
      transport: http(process.env.BASE_RPC_URL || 'https://mainnet.base.org'),
    })
  }

  private getWalletClient() {
    return createWalletClient({
      account: this.getAccount(),
      chain: base,
      transport: http(process.env.BASE_RPC_URL || 'https://mainnet.base.org'),
    })
  }

  /**
   * Main tick function - called by cron or API endpoint.
   * Runs one cycle of the autonomous loop.
   */
  async tick(): Promise<{ actions: string[] }> {
    const actions: string[] = []

    try {
      // 1. Create new pool if needed
      if (await this.shouldCreatePool()) {
        await this.createNewPool()
        actions.push('Created new pool')
      }

      // 2. Start any ready pools (time reached or full)
      const startedPools = await this.startReadyPools()
      if (startedPools > 0) {
        actions.push(`Started ${startedPools} pools`)
      }

      // 3. Progress active games (generate next question)
      const progressedGames = await this.progressActiveGames()
      if (progressedGames > 0) {
        actions.push(`Progressed ${progressedGames} games`)
      }

      // 4. Distribute prizes for completed games
      const distributed = await this.distributeCompletedGames()
      if (distributed > 0) {
        actions.push(`Distributed prizes for ${distributed} games`)
      }
    } catch (error) {
      console.error('[Agent] Tick error:', error)
      actions.push(`Error: ${error instanceof Error ? error.message : 'Unknown'}`)
    }

    return { actions }
  }

  /**
   * Decide whether to create a new pool.
   * Creates one if there are no OPEN pools.
   */
  private async shouldCreatePool(): Promise<boolean> {
    const openPools = await prisma.pool.count({
      where: { status: 'OPEN' },
    })
    return openPools === 0
  }

  /**
   * Create a new pool on-chain and in the database.
   */
  async createNewPool(): Promise<number> {
    const entryFee = parseEther('0.001') // 0.001 ETH for testing
    const maxPlayers = 10
    const startTimeUnix = Math.floor(Date.now() / 1000) + 600 // 10 min from now

    // Create on-chain
    const walletClient = this.getWalletClient()
    const publicClient = this.getPublicClient()

    const hash = await walletClient.writeContract({
      address: this.contractAddress,
      abi: KOL_GAME_POOL_ABI,
      functionName: 'createPool',
      args: [entryFee, BigInt(maxPlayers), BigInt(startTimeUnix)],
    })

    const receipt = await publicClient.waitForTransactionReceipt({ hash })
    console.log('[Agent] Pool created on-chain, tx:', receipt.transactionHash)

    // Get pool count to determine the contract pool ID
    const poolCounter = await publicClient.readContract({
      address: this.contractAddress,
      abi: KOL_GAME_POOL_ABI,
      functionName: 'poolCount',
    })
    const contractPoolId = Number(poolCounter) - 1

    // Create in database
    const pool = await prisma.pool.create({
      data: {
        contractId: contractPoolId,
        entryFee: formatEther(entryFee),
        prizePool: '0',
        maxPlayers,
        startTime: new Date(startTimeUnix * 1000),
      },
    })

    // Post to Farcaster
    await this.postToFarcaster(
      `🎮 NEW POOL OPEN!\n\n` +
        `Entry: ${formatEther(entryFee)} ETH\n` +
        `Players: 0/${maxPlayers}\n` +
        `Starts in 10 minutes!\n\n` +
        `Guess the KOL from AI-generated impersonations. Play now! 👇`
    )

    console.log('[Agent] Pool created in DB:', pool.id)
    return pool.id
  }

  /**
   * Start pools whose start time has passed.
   * Pre-generates ALL questions so there is zero delay between rounds.
   */
  async startReadyPools(): Promise<number> {
    const readyPools = await prisma.pool.findMany({
      where: {
        status: 'OPEN',
        startTime: { lte: new Date() },
      },
      include: { players: true, game: { include: { questions: true } } },
    })

    let started = 0
    for (const pool of readyPools) {
      const totalQuestions = 10
      let game = pool.game

      // Start the pool
      await prisma.pool.update({
        where: { id: pool.id },
        data: { status: 'STARTED' },
      })

      if (game) {
        // Game already exists — ensure it's PLAYING
        if (game.status !== 'PLAYING') {
          await prisma.game.update({
            where: { id: game.id },
            data: { status: 'PLAYING', currentQuestion: totalQuestions },
          })
        }
      } else {
        // Create game record
        game = await prisma.game.create({
          data: {
            poolId: pool.id,
            status: 'PLAYING',
            currentQuestion: totalQuestions,
            totalQuestions,
          },
          include: { questions: true },
        })
      }

      // Pre-generate all questions if they don't exist yet
      const existingCount = game.questions?.length ?? 0
      if (existingCount < totalQuestions) {
        console.log(`[Agent] Pre-generating ${totalQuestions - existingCount} questions for game ${game.id}...`)

        for (let i = existingCount + 1; i <= totalQuestions; i++) {
          const difficulty = i <= 3 ? 'easy' : i <= 7 ? 'medium' : 'hard'
          try {
            const generated = await this.questionGenerator.generate(difficulty)
            await prisma.question.create({
              data: {
                gameId: game.id,
                questionNumber: i,
                text: generated.text,
                correctAnswer: generated.correctAnswer,
                correctKOLFid: generated.correctKOL.fid,
                options: generated.options as object[],
                difficulty,
              },
            })
          } catch (error) {
            const msg = error instanceof Error ? error.message : 'Unknown'
            console.error(`[Agent] Failed to generate question ${i}:`, msg)
            this.lastError = msg
            break
          }
        }

        this.lastError = null
        console.log(`[Agent] All questions pre-generated for game ${game.id}`)
      }

      // Broadcast game start (optional, no-op if Pusher not configured)
      try {
        const pusher = getPusherServer()
        await pusher.trigger(`pool-${pool.id}`, 'game-started', {
          poolId: pool.id,
          totalQuestions,
        })
      } catch {
        // Pusher not configured, game still works via polling
      }

      started++
    }

    return started
  }

  /** Last error encountered during question generation (surfaced to clients) */
  lastError: string | null = null

  /**
   * Check active games and finish ones where all question cycles have elapsed.
   * Questions are pre-generated at game start, so this only handles cleanup.
   */
  async progressActiveGames(): Promise<number> {
    const activeGames = await prisma.game.findMany({
      where: { status: { in: ['PLAYING', 'WAITING'] } },
      include: {
        pool: true,
        questions: { orderBy: { questionNumber: 'asc' }, take: 1 },
      },
    })

    let progressed = 0

    for (const game of activeGames) {
      // Upgrade WAITING games to PLAYING
      if (game.status === 'WAITING') {
        await prisma.game.update({
          where: { id: game.id },
          data: { status: 'PLAYING' },
        })
        if (game.pool.status === 'OPEN') {
          await prisma.pool.update({
            where: { id: game.pool.id },
            data: { status: 'STARTED' },
          })
        }
      }

      const firstQuestion = game.questions[0]
      if (!firstQuestion) continue

      // Check if all question cycles have elapsed
      const gameStartTime = firstQuestion.createdAt.getTime()
      const totalGameDuration = game.totalQuestions * QUESTION_CYCLE * 1000
      const elapsed = Date.now() - gameStartTime

      if (elapsed >= totalGameDuration) {
        await prisma.game.update({
          where: { id: game.id },
          data: { status: 'FINISHED' },
        })
        progressed++
      }
    }

    return progressed
  }

  /**
   * Reveal the correct answer and update scores.
   * Called by /api/game/state when elapsed time exceeds QUESTION_TIME_LIMIT.
   */
  async revealAnswer(
    poolId: number,
    questionId: number,
    correctAnswer: string,
    correctKOL: { fid: number; username: string; displayName: string; pfpUrl: string | null }
  ) {
    // Get all answers for this question
    const answers = await prisma.answer.findMany({
      where: { questionId },
      include: { player: true },
    })

    // Score each answer (always re-score since answers can be changed)
    for (const answer of answers) {
      const isCorrect = this.answerMatcher.isCorrect(answer.answer, correctAnswer)
      const points = isCorrect ? calculatePoints(QUESTION_TIME_LIMIT - answer.timeElapsed) : 0

      // Only update if score changed (avoid double-incrementing)
      if (answer.isCorrect !== isCorrect || answer.points !== points) {
        const oldPoints = answer.points

        await prisma.answer.update({
          where: { id: answer.id },
          data: { isCorrect, points },
        })

        // Adjust player score by the delta
        const delta = points - oldPoints
        if (delta !== 0) {
          await prisma.player.update({
            where: { id: answer.playerId },
            data: { score: { increment: delta } },
          })
        }
      }
    }

    // Get updated leaderboard
    const players = await prisma.player.findMany({
      where: { poolId },
      orderBy: { score: 'desc' },
    })

    // Broadcast reveal (optional)
    try {
      const pusher = getPusherServer()
      await pusher.trigger(`pool-${poolId}`, 'reveal', {
        questionId,
        correctAnswer,
        correctKOL,
        leaderboard: players.map((p) => ({
          fid: p.fid,
          username: p.username,
          score: p.score,
          pfpUrl: p.pfpUrl,
          isAgent: p.isAgent,
        })),
      })
    } catch {
      // Pusher not configured
    }

    return players.map((p) => ({
      fid: p.fid,
      username: p.username,
      score: p.score,
      pfpUrl: p.pfpUrl,
      isAgent: p.isAgent,
    }))
  }

  /**
   * Distribute prizes for completed games.
   */
  private async distributeCompletedGames(): Promise<number> {
    const finishedGames = await prisma.game.findMany({
      where: { status: 'FINISHED' },
      include: {
        pool: {
          include: {
            players: { orderBy: { score: 'desc' } },
          },
        },
      },
    })

    let distributed = 0

    for (const game of finishedGames) {
      const pool = game.pool
      if (pool.status === 'COMPLETED') continue
      if (pool.players.length === 0) continue

      const prizePoolWei = parseEther(pool.prizePool || '0')
      if (prizePoolWei === 0n) {
        // No prize pool (free game), just mark as completed
        await prisma.pool.update({
          where: { id: pool.id },
          data: { status: 'COMPLETED' },
        })
        continue
      }

      // Calculate prizes: 50% / 30% / 15% / 5% platform
      const top3 = pool.players.slice(0, Math.min(3, pool.players.length))
      const platformAmount = (prizePoolWei * 5n) / 100n
      const distributable = prizePoolWei - platformAmount

      const prizeShares = [50n, 30n, 20n]
      const prizes: bigint[] = []
      const winnerAddresses: `0x${string}`[] = []

      for (let i = 0; i < top3.length; i++) {
        const share = prizeShares[i] || 0n
        const prize = (distributable * share) / 100n
        prizes.push(prize)
        winnerAddresses.push(top3[i].address as `0x${string}`)
      }

      try {
        // Distribute on-chain
        const walletClient = this.getWalletClient()
        const publicClient = this.getPublicClient()

        const hash = await walletClient.writeContract({
          address: this.contractAddress,
          abi: KOL_GAME_POOL_ABI,
          functionName: 'distributePrizes',
          args: [BigInt(pool.contractId), winnerAddresses, prizes],
        })

        await publicClient.waitForTransactionReceipt({ hash })

        // Update pool status and store tx hash
        await prisma.pool.update({
          where: { id: pool.id },
          data: { status: 'COMPLETED', prizeTxHash: hash },
        })

        // Broadcast results (optional)
        try {
          const pusher = getPusherServer()
          await pusher.trigger(`pool-${pool.id}`, 'game-ended', {
            winners: top3.map((p, i) => ({
              fid: p.fid,
              username: p.username,
              score: p.score,
              prize: formatEther(prizes[i]),
            })),
          })
        } catch {
          // Pusher not configured
        }

        // Post to Farcaster
        const winnerText = top3
          .map((p, i) => {
            const medal = ['🥇', '🥈', '🥉'][i]
            return `${medal} @${p.username}: ${formatEther(prizes[i])} ETH`
          })
          .join('\n')

        await this.postToFarcaster(
          `🏆 GAME RESULTS!\n\n${winnerText}\n\nPrizes distributed on Base! 💸\nPlay the next round 👇`
        )

        distributed++
      } catch (error) {
        console.error(`[Agent] Error distributing prizes for pool ${pool.id}:`, error)
      }
    }

    return distributed
  }

  /**
   * Distribute prizes for a specific pool.
   * Called by /api/game/claim-prize when a winner triggers distribution.
   * Returns the transaction hash on success.
   */
  async distributePrizesForPool(poolId: number): Promise<string> {
    const pool = await prisma.pool.findUnique({
      where: { id: poolId },
      include: {
        players: { orderBy: { score: 'desc' } },
        game: true,
      },
    })

    if (!pool) throw new Error('Pool not found')
    if (pool.prizeTxHash) return pool.prizeTxHash // Already distributed

    // Game must be FINISHED or pool must be COMPLETED
    if (pool.game?.status !== 'FINISHED' && pool.status !== 'COMPLETED') {
      throw new Error('Game is not finished yet')
    }

    if (pool.players.length === 0) throw new Error('No players in pool')

    const prizePoolWei = parseEther(pool.prizePool || '0')
    if (prizePoolWei === 0n) {
      // Free game, mark as completed
      await prisma.pool.update({
        where: { id: pool.id },
        data: { status: 'COMPLETED' },
      })
      throw new Error('No prize pool to distribute (free game)')
    }

    const top3 = pool.players.slice(0, Math.min(3, pool.players.length))
    const platformAmount = (prizePoolWei * 5n) / 100n
    const distributable = prizePoolWei - platformAmount

    const prizeShares = [50n, 30n, 20n]
    const prizes: bigint[] = []
    const winnerAddresses: `0x${string}`[] = []

    for (let i = 0; i < top3.length; i++) {
      const share = prizeShares[i] || 0n
      const prize = (distributable * share) / 100n
      prizes.push(prize)
      winnerAddresses.push(top3[i].address as `0x${string}`)
    }

    const walletClient = this.getWalletClient()
    const publicClient = this.getPublicClient()

    const hash = await walletClient.writeContract({
      address: this.contractAddress,
      abi: KOL_GAME_POOL_ABI,
      functionName: 'distributePrizes',
      args: [BigInt(pool.contractId), winnerAddresses, prizes],
    })

    await publicClient.waitForTransactionReceipt({ hash })

    await prisma.pool.update({
      where: { id: pool.id },
      data: { status: 'COMPLETED', prizeTxHash: hash },
    })

    return hash
  }

  /**
   * Post a cast to Farcaster via Neynar API.
   */
  async postToFarcaster(text: string) {
    if (!process.env.NEYNAR_API_KEY || !process.env.SIGNER_UUID) {
      console.log('[Agent] Farcaster post (no signer configured):', text)
      return
    }

    try {
      await fetch('https://api.neynar.com/v2/farcaster/cast', {
        method: 'POST',
        headers: {
          'x-api-key': process.env.NEYNAR_API_KEY!,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          signer_uuid: process.env.SIGNER_UUID,
          text,
        }),
      })
    } catch (error) {
      console.error('[Agent] Error posting to Farcaster:', error)
    }
  }
}
