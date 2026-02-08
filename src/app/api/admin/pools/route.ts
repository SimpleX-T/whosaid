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

    if (maxPlayers < 1 || maxPlayers > 100) {
      return NextResponse.json(
        { error: "Max players must be between 1 and 100" },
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

/**
 * DELETE /api/admin/pools - End (force-finish) a pool and its game
 *
 * Body: { id: number }
 */
export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json(
        { error: "Missing pool id" },
        { status: 400 },
      );
    }

    const pool = await prisma.pool.findUnique({
      where: { id: Number(id) },
      include: { game: true },
    });

    if (!pool) {
      return NextResponse.json(
        { error: "Pool not found" },
        { status: 404 },
      );
    }

    if (pool.status === "COMPLETED") {
      return NextResponse.json(
        { error: "Pool is already completed" },
        { status: 400 },
      );
    }

    // Mark pool as COMPLETED
    await prisma.pool.update({
      where: { id: pool.id },
      data: { status: "COMPLETED" },
    });

    // Mark game as FINISHED if it exists
    if (pool.game) {
      await prisma.game.update({
        where: { id: pool.game.id },
        data: { status: "FINISHED" },
      });
    }

    return NextResponse.json({
      message: `Pool #${pool.id} ended successfully`,
    });
  } catch (error) {
    console.error("[Admin Pools] Delete/End error:", error);
    return NextResponse.json(
      { error: "Failed to end pool" },
      { status: 500 },
    );
  }
}

/**
 * PATCH /api/admin/pools - Update an existing pool
 */
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, entryFee, maxPlayers, startTime } = body;

    if (!id) {
      return NextResponse.json(
        { error: "Missing pool id" },
        { status: 400 },
      );
    }

    const pool = await prisma.pool.findUnique({
      where: { id: Number(id) },
    });

    if (!pool) {
      return NextResponse.json(
        { error: "Pool not found" },
        { status: 404 },
      );
    }

    if (pool.status !== "OPEN") {
      return NextResponse.json(
        { error: "Only OPEN pools can be edited" },
        { status: 400 },
      );
    }

    if (typeof maxPlayers === "number") {
      if (maxPlayers < 1 || maxPlayers > 100) {
        return NextResponse.json(
          { error: "Max players must be between 1 and 100" },
          { status: 400 },
        );
      }
    }

    if (typeof entryFee !== "string" || entryFee.trim().length === 0) {
      return NextResponse.json(
        { error: "Entry fee is required" },
        { status: 400 },
      );
    }

    let parsedStartTime: Date | null = null;
    if (typeof startTime === "string") {
      parsedStartTime = new Date(startTime);
      if (Number.isNaN(parsedStartTime.getTime())) {
        return NextResponse.json(
          { error: "Invalid start time" },
          { status: 400 },
        );
      }
      if (parsedStartTime.getTime() <= Date.now()) {
        return NextResponse.json(
          { error: "Start time must be in the future" },
          { status: 400 },
        );
      }
    }

    const updatedPool = await prisma.pool.update({
      where: { id: pool.id },
      data: {
        entryFee: entryFee.toString(),
        maxPlayers: typeof maxPlayers === "number" ? maxPlayers : pool.maxPlayers,
        ...(parsedStartTime ? { startTime: parsedStartTime } : {}),
      },
    });

    return NextResponse.json({
      pool: updatedPool,
      message: "Pool updated successfully",
    });
  } catch (error) {
    console.error("[Admin Pools] Update error:", error);
    return NextResponse.json(
      { error: "Failed to update pool" },
      { status: 500 },
    );
  }
}
