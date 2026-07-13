import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export async function POST(req: Request) {
    try {
        const session = await auth();
        if (!session || !session.user?.id) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }

        const body = await req.json();
        const { groupId, content } = body;

        if (!groupId || !content || typeof content !== "string" || !content.trim()) {
            return NextResponse.json(
                { message: "groupId and content are required" },
                { status: 400 }
            );
        }

        const userId = session.user.id;

        // Verify user is a verified member of the target group
        const membership = await db.groupMember.findUnique({
            where: {
                groupId_userId: {
                    groupId: groupId,
                    userId: userId,
                },
            },
        });

        if (!membership) {
            return NextResponse.json(
                { message: "You are not a member of this journey coordination group" },
                { status: 403 }
            );
        }

        // Insert message into db.message
        const message = await db.message.create({
            data: {
                groupId: groupId,
                senderId: userId,
                content: content.trim(),
            },
            include: {
                sender: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        image: true,
                    },
                },
            },
        });

        return NextResponse.json(
            { message: "Message sent successfully", data: message },
            { status: 201 }
        );
    } catch (error) {
        console.error("Post Message Error:", error);
        return NextResponse.json(
            { message: "Internal Server Error" },
            { status: 500 }
        );
    }
}
