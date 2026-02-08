import { NextResponse } from "next/server";
import { prisma } from "~/lib/db";

/**
 * GET /api/admin/users - List all users with their stats
 */
export async function GET() {
  try {
    // Get all unique players
    const players = await prisma.player.findMany({
      distinct: ["fid"],
      orderBy: { id: "desc" },
      include: {
        answers: {
          select: { isCorrect: true, points: true },
        },
        pool: {
          select: { status: true, prizePool: true },
        },
      },
    });

    // Get aggregated stats per player
    const playerStats = await prisma.player.groupBy({
      by: ["fid"],
      _count: { poolId: true },
      _sum: { score: true },
    });

    const statsMap = new Map(playerStats.map((p) => [p.fid, p]));

    // Calculate user stats
    const users = players.map((player) => {
      const stats = statsMap.get(player.fid);

      // Count wins (simple: player was in a completed pool - would need ranking logic)
      const completedGames = players.filter(
        (p) => p.fid === player.fid && p.pool.status === "COMPLETED",
      ).length;

      return {
        id: player.id,
        fid: player.fid,
        username: player.username,
        pfpUrl: player.pfpUrl,
        isAgent: player.isAgent,
        gamesPlayed: stats?._count?.poolId || 0,
        totalWins: Math.floor(completedGames / 3), // Simplified estimate
        totalEarnings: "0.00", // Would need to track prize distributions
      };
    });

    // Dedupe by FID
    const uniqueUsers = Array.from(
      new Map(users.map((u) => [u.fid, u])).values(),
    );

    return NextResponse.json({ users: uniqueUsers });
  } catch (error) {
    console.error("[Admin Users] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch users" },
      { status: 500 },
    );
  }
}
