import { NextRequest, NextResponse } from "next/server";
import { prisma } from "~/lib/db";

/**
 * GET /api/admin/analytics - Get analytics data
 */
export async function GET(request: NextRequest) {
  try {
    const period = request.nextUrl.searchParams.get("period") || "7d";

    // Calculate date range
    let startDate: Date;
    const now = new Date();

    switch (period) {
      case "7d":
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case "30d":
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(0); // All time
    }

    // Get aggregated stats
    const [pools, players, completedPools] = await Promise.all([
      prisma.pool.findMany({
        where: { createdAt: { gte: startDate } },
        select: {
          id: true,
          status: true,
          prizePool: true,
          playerCount: true,
          createdAt: true,
        },
      }),
      prisma.player.findMany({
        where: { pool: { createdAt: { gte: startDate } } },
        distinct: ["fid"],
      }),
      prisma.pool.findMany({
        where: {
          status: "COMPLETED",
          createdAt: { gte: startDate },
        },
        select: { prizePool: true },
      }),
    ]);

    // Calculate total revenue (5% of completed pools)
    const totalRevenue = completedPools.reduce((sum, pool) => {
      return sum + parseFloat(pool.prizePool || "0") * 0.05;
    }, 0);

    const totalGames = pools.filter((p) => p.status === "COMPLETED").length;
    const totalPlayers = players.length;
    const averagePlayersPerGame =
      totalGames > 0
        ? pools.reduce((sum, p) => sum + p.playerCount, 0) / pools.length
        : 0;

    // Calculate daily stats
    const dailyMap = new Map<
      string,
      { games: number; players: number; revenue: number }
    >();

    pools.forEach((pool) => {
      const dateKey = pool.createdAt.toISOString().split("T")[0];
      const existing = dailyMap.get(dateKey) || {
        games: 0,
        players: 0,
        revenue: 0,
      };

      if (pool.status === "COMPLETED") {
        existing.games += 1;
        existing.revenue += parseFloat(pool.prizePool || "0") * 0.05;
      }
      existing.players += pool.playerCount;

      dailyMap.set(dateKey, existing);
    });

    const dailyStats = Array.from(dailyMap.entries())
      .map(([date, stats]) => ({
        date,
        games: stats.games,
        players: stats.players,
        revenue: stats.revenue.toFixed(4),
      }))
      .sort((a, b) => b.date.localeCompare(a.date));

    return NextResponse.json({
      totalRevenue: totalRevenue.toFixed(4),
      totalGames,
      totalPlayers,
      averagePlayersPerGame,
      dailyStats,
    });
  } catch (error) {
    console.error("[Admin Analytics] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch analytics" },
      { status: 500 },
    );
  }
}
