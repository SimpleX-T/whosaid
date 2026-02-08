import { createPublicClient, createWalletClient, http, parseEther, formatEther } from 'viem'
import { base } from 'viem/chains'
import { privateKeyToAccount } from 'viem/accounts'
import { prisma } from '~/lib/db'
import { getPusherServer } from '~/lib/pusher'
import { QuestionGenerator } from './question-generator'
import { AnswerMatcher, calculatePoints } from './answer-matcher'
import { KOL_GAME_POOL_ABI } from '~/lib/contracts/abi'

/**
 * GameMasterAgent is the autonomous agent that:
 * - Creates pools on a schedule
 * - Starts games when pools are ready
 * - Generates questions using AI
 * - Broadcasts questions in real-time
 * - Scores answers
 * - Distributes prizes via smart contract
 * - Posts updates to Farcaster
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
   * Start pools whose start time has passed or that are full.
   */
  private async startReadyPools(): Promise<number> {
    const readyPools = await prisma.pool.findMany({
      where: {
        status: 'OPEN',
        OR: [
          { startTime: { lte: new Date() } },
          // Don't start if less than 2 players
        ],
      },
      include: { players: true },
    })

    let started = 0
    for (const pool of readyPools) {
      if (pool.playerCount < 2) {
        // Extend the start time if not enough players
        if (pool.startTime <= new Date()) {
          await prisma.pool.update({
            where: { id: pool.id },
            data: {
              startTime: new Date(Date.now() + 5 * 60 * 1000), // Extend 5 min
            },
          })
        }
        continue
      }

      // Start the game
      await prisma.pool.update({
        where: { id: pool.id },
        data: { status: 'STARTED' },
      })

      // Create game record
      await prisma.game.create({
        data: {
          poolId: pool.id,
          status: 'PLAYING',
          currentQuestion: 0,
          totalQuestions: 10,
        },
      })

      // Broadcast game start
      const pusher = getPusherServer()
      await pusher.trigger(`pool-${pool.id}`, 'game-started', {
        poolId: pool.id,
        totalQuestions: 10,
      })

      started++
    }

    return started
  }

  /**
   * Progress active games by generating the next question.
   */
  private async progressActiveGames(): Promise<number> {
    const activeGames = await prisma.game.findMany({
      where: { status: 'PLAYING' },
      include: {
        pool: { include: { players: true } },
        questions: { orderBy: { questionNumber: 'desc' }, take: 1 },
      },
    })

    let progressed = 0

    for (const game of activeGames) {
      const lastQuestion = game.questions[0]

      // Check if we need to generate the next question
      // Generate if: no questions yet, OR last question was asked more than 8 seconds ago
      const shouldGenerate =
        !lastQuestion ||
        Date.now() - lastQuestion.createdAt.getTime() > 8000

      if (!shouldGenerate) continue

      // Check if game is complete
      if (game.currentQuestion >= game.totalQuestions) {
        await prisma.game.update({
          where: { id: game.id },
          data: { status: 'FINISHED' },
        })
        continue
      }

      // Generate next question
      const nextQuestionNumber = game.currentQuestion + 1
      const difficulty =
        nextQuestionNumber <= 3 ? 'easy' : nextQuestionNumber <= 7 ? 'medium' : 'hard'

      try {
        const generated = await this.questionGenerator.generate(difficulty)

        // Save question to database
        const question = await prisma.question.create({
          data: {
            gameId: game.id,
            questionNumber: nextQuestionNumber,
            text: generated.text,
            correctAnswer: generated.correctAnswer,
            correctKOLFid: generated.correctKOL.fid,
            options: generated.options as object[],
            difficulty,
          },
        })

        // Update game progress
        await prisma.game.update({
          where: { id: game.id },
          data: { currentQuestion: nextQuestionNumber },
        })

        // Broadcast question to all players (without correct answer!)
        const pusher = getPusherServer()
        await pusher.trigger(`pool-${game.poolId}`, 'question', {
          questionId: question.id,
          questionNumber: nextQuestionNumber,
          totalQuestions: game.totalQuestions,
          text: generated.text,
          options: generated.options,
          timeLimit: 5,
        })

        // Schedule reveal after 6 seconds
        setTimeout(async () => {
          await this.revealAnswer(game.poolId, question.id, generated.correctAnswer, generated.correctKOL)
        }, 6000)

        progressed++
      } catch (error) {
        console.error(`[Agent] Error generating question for game ${game.id}:`, error)
      }
    }

    return progressed
  }

  /**
   * Reveal the correct answer and update scores.
   */
  private async revealAnswer(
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

    // Score each answer
    for (const answer of answers) {
      const isCorrect = this.answerMatcher.isCorrect(answer.answer, correctAnswer)
      const points = isCorrect ? calculatePoints(5 - answer.timeElapsed) : 0

      await prisma.answer.update({
        where: { id: answer.id },
        data: { isCorrect, points },
      })

      // Update player score
      if (isCorrect) {
        await prisma.player.update({
          where: { id: answer.playerId },
          data: { score: { increment: points } },
        })
      }
    }

    // Get updated leaderboard
    const players = await prisma.player.findMany({
      where: { poolId },
      orderBy: { score: 'desc' },
    })

    // Broadcast reveal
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
      })),
    })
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

      const prizeShares = [50n, 30n, 20n] // Adjusted for case when < 3 players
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

        // Update pool status
        await prisma.pool.update({
          where: { id: pool.id },
          data: { status: 'COMPLETED' },
        })

        // Broadcast results
        const pusher = getPusherServer()
        await pusher.trigger(`pool-${pool.id}`, 'game-ended', {
          winners: top3.map((p, i) => ({
            fid: p.fid,
            username: p.username,
            score: p.score,
            prize: formatEther(prizes[i]),
          })),
        })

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
