import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '~/lib/db'

/**
 * POST /api/game/join - Register a player in a pool after they join on-chain.
 *
 * Body: { poolId: number, fid: number, address: string, username?: string, pfpUrl?: string }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { poolId, fid, address, username, pfpUrl } = body

    if (!poolId || !fid || !address) {
      return NextResponse.json(
        { error: 'Missing required fields: poolId, fid, address' },
        { status: 400 }
      )
    }

    // Find the pool
    const pool = await prisma.pool.findUnique({ where: { id: poolId } })
    if (!pool) {
      return NextResponse.json({ error: 'Pool not found' }, { status: 404 })
    }

    if (pool.status !== 'OPEN') {
      return NextResponse.json({ error: 'Pool is not open' }, { status: 400 })
    }

    if (pool.playerCount >= pool.maxPlayers) {
      return NextResponse.json({ error: 'Pool is full' }, { status: 400 })
    }

    // Check if already joined
    const existing = await prisma.player.findUnique({
      where: { poolId_fid: { poolId, fid } },
    })

    if (existing) {
      return NextResponse.json({ error: 'Already joined this pool' }, { status: 400 })
    }

    // Create player record
    const player = await prisma.player.create({
      data: {
        poolId,
        fid,
        address: address.toLowerCase(),
        username,
        pfpUrl,
      },
    })

    // Update pool player count and prize pool
    const entryFeeNum = parseFloat(pool.entryFee)
    const currentPrize = parseFloat(pool.prizePool || '0')

    await prisma.pool.update({
      where: { id: poolId },
      data: {
        playerCount: { increment: 1 },
        prizePool: (currentPrize + entryFeeNum).toString(),
      },
    })

    return NextResponse.json({
      success: true,
      player: {
        id: player.id,
        fid: player.fid,
        username: player.username,
      },
    })
  } catch (error) {
    console.error('[Join] Error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to join pool' },
      { status: 500 }
    )
  }
}
