import { NextRequest, NextResponse } from 'next/server'
import { GameMasterAgent } from '~/lib/agent/gamemaster'

/**
 * Agent tick endpoint - called by cron job or manually.
 * Runs one cycle of the autonomous game loop.
 *
 * Protected by AGENT_SECRET to prevent unauthorized calls.
 */
export async function POST(request: NextRequest) {
  // Verify agent secret
  const authHeader = request.headers.get('Authorization')
  const agentSecret = process.env.AGENT_SECRET

  if (agentSecret && authHeader !== `Bearer ${agentSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const agent = new GameMasterAgent()
    const result = await agent.tick()

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      ...result,
    })
  } catch (error) {
    console.error('[Agent Tick] Error:', error)
    return NextResponse.json(
      {
        error: 'Agent tick failed',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}

// Also support GET for easy testing
export async function GET(request: NextRequest) {
  return POST(request)
}
