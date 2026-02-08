import { NextRequest, NextResponse } from 'next/server'
import { GameMasterAgent } from '~/lib/agent/gamemaster'

/**
 * Manually trigger pool creation (for testing/admin).
 */
export async function POST(request: NextRequest) {
  const authHeader = request.headers.get('Authorization')
  const agentSecret = process.env.AGENT_SECRET

  if (agentSecret && authHeader !== `Bearer ${agentSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const agent = new GameMasterAgent()
    const poolId = await agent.createNewPool()

    return NextResponse.json({
      success: true,
      poolId,
    })
  } catch (error) {
    console.error('[Create Pool] Error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
