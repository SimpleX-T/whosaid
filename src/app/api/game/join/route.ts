import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '~/lib/db'
import { toDecimalString } from '~/lib/utils'

/**
 * Agent FIDs start at this value and auto-increment.
 * Real Farcaster FIDs are < 1,000,000 currently, so this avoids collisions.
 */
const AGENT_FID_BASE = 9_000_000

/**
 * POST /api/game/join - Register a player in a pool after they join on-chain.
 *
 * Body: { poolId: number, fid?: number, address: string, username?: string, pfpUrl?: string, isAgent?: boolean }
 *
 * For agent players:
 *   - Set isAgent: true
 *   - fid is optional; if omitted, a unique agent FID is auto-assigned
 *   - address can be a placeholder (e.g. 0x0...)
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    let { poolId, fid, address, username, pfpUrl, isAgent } = body

    if (!poolId || !address) {
      return NextResponse.json(
        { error: 'Missing required fields: poolId, address' },
        { status: 400 }
      )
    }

    isAgent = Boolean(isAgent)

    // Auto-assign FID for agents that don't provide one
    if (!fid && isAgent) {
      const maxAgentPlayer = await prisma.player.findFirst({
        where: { fid: { gte: AGENT_FID_BASE } },
        orderBy: { fid: 'desc' },
        select: { fid: true },
      })
      fid = maxAgentPlayer ? maxAgentPlayer.fid + 1 : AGENT_FID_BASE
    }

    if (!fid) {
      return NextResponse.json(
        { error: 'Missing fid (required for human players)' },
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
        username: username || (isAgent ? `agent-${fid}` : null),
        pfpUrl,
        isAgent,
      },
    })

    // Update pool player count and prize pool
    const entryFeeNum = parseFloat(pool.entryFee)
    const currentPrize = parseFloat(pool.prizePool || '0')

    await prisma.pool.update({
      where: { id: poolId },
      data: {
        playerCount: { increment: 1 },
        prizePool: toDecimalString(currentPrize + entryFeeNum),
      },
    })

    return NextResponse.json({
      success: true,
      player: {
        id: player.id,
        fid: player.fid,
        username: player.username,
        isAgent: player.isAgent,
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
