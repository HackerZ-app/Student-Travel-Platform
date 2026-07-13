import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export async function POST(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id: tripId } = await params;
        const session = await auth();

        if (!session || !session.user?.id) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }

        // Find target trip to obtain its associated groupId
        const trip = await db.trip.findUnique({
            where: { id: tripId },
            select: {
                id: true,
                groupId: true,
                group: {
                    select: { id: true },
                },
            },
        });

        if (!trip) {
            return NextResponse.json({ message: "Trip not found" }, { status: 404 });
        }

        const targetGroupId = trip.group?.id || trip.groupId;
        if (!targetGroupId) {
            return NextResponse.json({ message: "Group chat not initialized for this journey" }, { status: 404 });
        }

        const userId = session.user.id;

        // Prevent duplicate joins
        const existingMember = await db.groupMember.findUnique({
            where: {
                groupId_userId: {
                    groupId: targetGroupId,
                    userId: userId,
                },
            },
        });

        if (existingMember) {
            return NextResponse.json(
                { message: "You are already a member of this journey group" },
                { status: 400 }
            );
        }

        // Insert new group member record
        const member = await db.groupMember.create({
            data: {
                groupId: targetGroupId,
                userId: userId,
                role: "MEMBER",
            },
        });

        return NextResponse.json(
            { message: "Joined journey group successfully", memberId: member.id },
            { status: 201 }
        );
    } catch (error) {
        console.error("Join Trip Error:", error);
        return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
    }
}
