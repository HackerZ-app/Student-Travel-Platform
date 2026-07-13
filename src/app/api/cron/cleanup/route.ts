import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(req: Request) {
    try {
        const authHeader = req.headers.get("authorization");
        const cronSecret = process.env.CRON_SECRET;

        // Secure authentication via Vercel Cron Secret header
        if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
            return NextResponse.json(
                { success: false, message: "Unauthorized Cron Request" },
                { status: 401 }
            );
        }

        // Calculate timestamp for 24 hours ago
        const cutoffDate = new Date(Date.now() - 24 * 60 * 60 * 1000);

        // Update all journeys older than 24 hours that are still active (OPEN or FULL) to COMPLETED
        const updateResult = await db.journey.updateMany({
            where: {
                departureWindow: {
                    lt: cutoffDate,
                },
                status: {
                    notIn: ["COMPLETED", "CANCELLED"],
                },
            },
            data: {
                status: "COMPLETED",
            },
        });

        return NextResponse.json(
            {
                success: true,
                message: `Cleaned up ${updateResult.count} expired journey(s).`,
                updatedCount: updateResult.count,
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Cron Cleanup Error:", error);
        return NextResponse.json(
            { success: false, message: "Internal Server Error during cron cleanup" },
            { status: 500 }
        );
    }
}
