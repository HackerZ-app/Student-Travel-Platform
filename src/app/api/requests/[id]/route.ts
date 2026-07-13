import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export async function PATCH(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth();

        if (!session || !session.user?.id) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }

        const { id } = await params;
        const body = await req.json();
        const { status } = body;

        if (status !== "ACCEPTED" && status !== "REJECTED") {
            return NextResponse.json(
                { message: "Invalid status. Must be either ACCEPTED or REJECTED" },
                { status: 400 }
            );
        }

        const request = await db.request.findUnique({
            where: { id },
            include: {
                journey: true,
            },
        });

        if (!request) {
            return NextResponse.json({ message: "Request not found" }, { status: 404 });
        }

        // SECURITY CHECK: Ensure the logged-in user is exactly the creator of the Journey
        if (request.journey.creatorId !== session.user.id) {
            return NextResponse.json(
                { message: "You are not authorized to manage requests for this journey" },
                { status: 403 }
            );
        }

        if (status === "ACCEPTED") {
            if (request.status === "ACCEPTED") {
                return NextResponse.json(
                    { message: "Request is already accepted" },
                    { status: 400 }
                );
            }

            if (request.journey.availableSeats <= 0) {
                return NextResponse.json(
                    { message: "No available seats on this journey" },
                    { status: 400 }
                );
            }

            const updatedRequest = await db.$transaction(async (tx) => {
                const reqUpdate = await tx.request.update({
                    where: { id },
                    data: { status: "ACCEPTED" },
                });

                const newSeats = request.journey.availableSeats - 1;
                const newStatus = newSeats === 0 ? "FULL" : request.journey.status;

                await tx.journey.update({
                    where: { id: request.journey.id },
                    data: {
                        availableSeats: newSeats,
                        status: newStatus,
                    },
                });

                return reqUpdate;
            });

            return NextResponse.json(
                { message: "Request accepted successfully", request: updatedRequest },
                { status: 200 }
            );
        }

        if (status === "REJECTED") {
            // If rejecting a previously accepted request, restore the seat cleanly
            if (request.status === "ACCEPTED") {
                const updatedRequest = await db.$transaction(async (tx) => {
                    const reqUpdate = await tx.request.update({
                        where: { id },
                        data: { status: "REJECTED" },
                    });

                    const newSeats = request.journey.availableSeats + 1;
                    const newStatus = request.journey.status === "FULL" ? "OPEN" : request.journey.status;

                    await tx.journey.update({
                        where: { id: request.journey.id },
                        data: {
                            availableSeats: newSeats,
                            status: newStatus,
                        },
                    });

                    return reqUpdate;
                });

                return NextResponse.json(
                    { message: "Request rejected successfully", request: updatedRequest },
                    { status: 200 }
                );
            }

            const updatedRequest = await db.request.update({
                where: { id },
                data: { status: "REJECTED" },
            });

            return NextResponse.json(
                { message: "Request rejected successfully", request: updatedRequest },
                { status: 200 }
            );
        }

        return NextResponse.json({ message: "Invalid action" }, { status: 400 });
    } catch (error) {
        console.error("Update Request Error:", error);
        return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
    }
}
