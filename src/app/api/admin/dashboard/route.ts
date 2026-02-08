import { NextResponse } from "next/server";
import { prisma } from "~/lib/db";

/**
 * GET /api/admin/dashboard - Get dashboard stats and recent activity
 */
export async function GET() {
  try {
    // Get pool counts
    const [totalPools, activePools, totalPlayers] = await Promise.all([
      prisma.pool.count(),
      prisma.pool.count({ where: { status: "STARTED" } }),
      prisma.player.count(),
    ]);

    // Get total revenue (sum of all prize pools from completed pools * 5%)
    const completedPools = await prisma.pool.findMany({
      where: { status: "COMPLETED" },
      select: { prizePool: true },
    });
    const totalRevenue = completedPools.reduce((sum, pool) => {
      const prizePool = parseFloat(pool.prizePool || "0");
      return sum + prizePool * 0.05; // 5% platform fee
    }, 0);

    // Get recent activity
    const recentPools = await prisma.pool.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      include: {
        game: { select: { status: true } },
        players: { select: { username: true }, take: 1 },
      },
    });

    const recentActivity = recentPools
      .flatMap((pool) => {
        const activities = [];

        // Pool created
        activities.push({
          id: pool.id * 1000,
          type: "pool_created" as const,
          message: `Pool #${pool.id} created`,
          time: formatRelativeTime(pool.createdAt),
        });

        // Game started
        if (pool.game && pool.status !== "OPEN") {
          activities.push({
            id: pool.id * 1000 + 1,
            type: "game_started" as const,
            message: `Game started in Pool #${pool.id}`,
            time: formatRelativeTime(pool.createdAt),
          });
        }

        // Game ended
        if (pool.status === "COMPLETED") {
          activities.push({
            id: pool.id * 1000 + 2,
            type: "game_ended" as const,
            message: `Pool #${pool.id} completed with ${pool.prizePool} ETH distributed`,
            time: formatRelativeTime(pool.updatedAt),
          });
        }

        return activities;
      })
      .slice(0, 8);

    return NextResponse.json({
      stats: {
        totalPools,
        activePools,
        totalPlayers,
        totalRevenue: totalRevenue.toFixed(4),
        poolsChange: 12, // Placeholder - would calculate from historical data
        playersChange: 8,
      },
      recentActivity,
    });
  } catch (error) {
    console.error("[Admin Dashboard] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch dashboard data" },
      { status: 500 },
    );
  }
}

function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}
