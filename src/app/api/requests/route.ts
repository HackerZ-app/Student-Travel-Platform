import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { createRequestSchema } from "@/lib/validations/journey";
import { Prisma } from "@prisma/client";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(req: Request) {
    try {
        const session = await auth();

        if (!session || !session.user?.id) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }

        const requesterId = session.user.id;

        const rateLimitResult = await checkRateLimit(`request_post_${requesterId}`);
        if (!rateLimitResult.success) {
            return NextResponse.json(
                { message: "Too Many Requests. Please slow down." },
                {
                    status: 429,
                    headers: {
                        "X-RateLimit-Limit": rateLimitResult.limit.toString(),
                        "X-RateLimit-Remaining": rateLimitResult.remaining.toString(),
                        "X-RateLimit-Reset": rateLimitResult.reset.toString(),
                    },
                }
            );
        }

        const body = await req.json();
        const { journeyId, message } = body;

        if (!journeyId || typeof journeyId !== "string") {
            return NextResponse.json(
                { message: "journeyId is required and must be a string" },
                { status: 400 }
            );
        }

        const validated = createRequestSchema.safeParse({ message });

        if (!validated.success) {
            return NextResponse.json(
                { message: "Invalid data", errors: validated.error.flatten() },
                { status: 400 }
            );
        }

        const journey = await db.journey.findUnique({
            where: { id: journeyId },
        });

        if (!journey) {
            return NextResponse.json({ message: "Journey not found" }, { status: 404 });
        }

        if (journey.status !== "OPEN") {
            return NextResponse.json(
                { message: "This journey is no longer open for join requests" },
                { status: 400 }
            );
        }

        if (journey.creatorId === requesterId) {
            return NextResponse.json(
                { message: "You cannot request to join your own journey" },
                { status: 400 }
            );
        }

        const existingRequest = await db.request.findUnique({
            where: {
                journeyId_requesterId: {
                    journeyId,
                    requesterId,
                },
            },
        });

        if (existingRequest) {
            return NextResponse.json(
                { message: "You have already submitted a request for this journey" },
                { status: 409 }
            );
        }

        const newRequest = await db.request.create({
            data: {
                journeyId,
                requesterId,
                message: validated.data.message || null,
                status: "PENDING",
            },
        });

        return NextResponse.json(
            { message: "Request submitted successfully", request: newRequest },
            { status: 201 }
        );
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
            return NextResponse.json(
                { message: "You have already submitted a request for this journey" },
                { status: 409 }
            );
        }
        console.error("Create Request Error:", error);
        return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
    }
}
