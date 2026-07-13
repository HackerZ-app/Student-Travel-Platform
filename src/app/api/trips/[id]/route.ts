import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export async function DELETE(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const session = await auth();

        if (!session || !session.user?.id) {
            return NextResponse.json(
                { message: "Unauthorized" },
                { status: 401 }
            );
        }

        const trip = await db.trip.findUnique({
            where: { id },
        });

        if (!trip) {
            return NextResponse.json(
                { message: "Trip not found" },
                { status: 404 }
            );
        }

        if (trip.userId !== session.user.id) {
            return NextResponse.json(
                { message: "Forbidden: You are not authorized to delete this trip" },
                { status: 403 }
            );
        }

        await db.trip.delete({
            where: { id },
        });

        return NextResponse.json(
            { message: "Trip deleted successfully" },
            { status: 200 }
        );
    } catch (error) {
        console.error("Delete Trip Error:", error);
        return NextResponse.json(
            { message: "Internal Server Error" },
            { status: 500 }
        );
    }
}
