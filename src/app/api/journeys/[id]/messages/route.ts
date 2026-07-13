import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { z } from "zod";
import { checkRateLimit } from "@/lib/rate-limit";

const messageSchema = z.object({
    content: z.string().trim().min(1, "Message cannot be empty").max(500, "Message cannot exceed 500 characters"),
});

export async function GET(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth();
        if (!session || !session.user?.id) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }

        const { id: journeyId } = await params;
        const currentUserId = session.user.id;

        const journey = await db.journey.findUnique({
            where: { id: journeyId },
            include: {
                requests: {
                    where: {
                        requesterId: currentUserId,
                        status: "ACCEPTED",
                    },
                },
            },
        });

        if (!journey) {
            return NextResponse.json({ message: "Journey not found" }, { status: 404 });
        }

        const isCreator = journey.creatorId === currentUserId;
        const isAcceptedCompanion = journey.requests.length > 0;

        if (!isCreator && !isAcceptedCompanion) {
            return NextResponse.json({ message: "Forbidden" }, { status: 403 });
        }

        const messages = await db.journeyMessage.findMany({
            where: { journeyId },
            orderBy: { createdAt: "asc" },
            include: {
                sender: {
                    select: {
                        id: true,
                        name: true,
                        image: true,
                    },
                },
            },
        });

        return NextResponse.json(messages, { status: 200 });
    } catch (error) {
        console.error("Fetch Journey Messages Error:", error);
        return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
    }
}

export async function POST(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth();
        if (!session || !session.user?.id) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }

        const currentUserId = session.user.id;

        const rateLimitResult = await checkRateLimit(`message_post_${currentUserId}`);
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

        const { id: journeyId } = await params;

        const body = await req.json();
        const validated = messageSchema.safeParse(body);
        if (!validated.success) {
            return NextResponse.json(
                { message: "Invalid content (must be non-empty and <= 500 characters)", errors: validated.error.flatten() },
                { status: 400 }
            );
        }

        const { content } = validated.data;

        const journey = await db.journey.findUnique({
            where: { id: journeyId },
            include: {
                requests: {
                    where: {
                        requesterId: currentUserId,
                        status: "ACCEPTED",
                    },
                },
            },
        });

        if (!journey) {
            return NextResponse.json({ message: "Journey not found" }, { status: 404 });
        }

        const isCreator = journey.creatorId === currentUserId;
        const isAcceptedCompanion = journey.requests.length > 0;

        if (!isCreator && !isAcceptedCompanion) {
            return NextResponse.json({ message: "Forbidden" }, { status: 403 });
        }

        const newMessage = await db.journeyMessage.create({
            data: {
                content,
                journeyId,
                senderId: currentUserId,
            },
            include: {
                sender: {
                    select: {
                        id: true,
                        name: true,
                        image: true,
                    },
                },
            },
        });

        return NextResponse.json(newMessage, { status: 201 });
    } catch (error) {
        console.error("Create Journey Message Error:", error);
        return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
    }
}
