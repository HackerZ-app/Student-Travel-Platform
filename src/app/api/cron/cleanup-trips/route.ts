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

        // Calculate cutoff date: 15 days ago from right now
        const cutoffDate = new Date(Date.now() - 15 * 24 * 60 * 60 * 1000);

        // Delete trips where the scheduled trip date is older than 15 days
        const deleteResult = await db.trip.deleteMany({
            where: {
                date: {
                    lt: cutoffDate,
                },
            },
        });

        return NextResponse.json(
            {
                success: true,
                message: `Cleaned up ${deleteResult.count} trip(s) older than 15 days.`,
                deletedCount: deleteResult.count,
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Cron Cleanup Trips Error:", error);
        return NextResponse.json(
            { success: false, message: "Internal Server Error during trip cleanup" },
            { status: 500 }
        );
    }
}
