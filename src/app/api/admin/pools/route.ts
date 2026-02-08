import { NextRequest, NextResponse } from "next/server";
import { prisma } from "~/lib/db";
import { GameMasterAgent } from "~/lib/agent/gamemaster";

/**
 * GET /api/admin/pools - List all pools
 */
export async function GET() {
  try {
    const pools = await prisma.pool.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return NextResponse.json({ pools });
  } catch (error) {
    console.error("[Admin Pools] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch pools" },
      { status: 500 },
    );
  }
}

/**
 * POST /api/admin/pools - Create a new pool
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { entryFee, maxPlayers, startMinutes } = body;

    // Validate input
    if (!entryFee || !maxPlayers || !startMinutes) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }

    if (maxPlayers < 2 || maxPlayers > 100) {
      return NextResponse.json(
        { error: "Max players must be between 2 and 100" },
        { status: 400 },
      );
    }

    if (startMinutes < 1) {
      return NextResponse.json(
        { error: "Start time must be at least 1 minute from now" },
        { status: 400 },
      );
    }

    // Use the GameMaster agent to create the pool (handles both on-chain and DB)
    const agent = new GameMasterAgent();

    // For now, create directly in DB (smart contract call can be added)
    const startTime = new Date(Date.now() + startMinutes * 60 * 1000);

    // Get next contract ID (simplified - in production, sync with on-chain)
    const lastPool = await prisma.pool.findFirst({
      orderBy: { contractId: "desc" },
    });
    const contractId = (lastPool?.contractId || 0) + 1;

    const pool = await prisma.pool.create({
      data: {
        contractId,
        entryFee: entryFee.toString(),
        prizePool: "0",
        maxPlayers: parseInt(maxPlayers),
        startTime,
      },
    });

    return NextResponse.json({
      pool,
      message: "Pool created successfully",
    });
  } catch (error) {
    console.error("[Admin Pools] Create error:", error);
    return NextResponse.json(
      { error: "Failed to create pool" },
      { status: 500 },
    );
  }
}
