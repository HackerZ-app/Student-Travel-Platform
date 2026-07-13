import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { createJourneySchema } from "@/lib/validations/journey";
import { Prisma } from "@prisma/client";

export async function POST(req: Request) {
    try {
        const session = await auth();

        if (!session || !session.user?.id) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }

        const body = await req.json();
        const validated = createJourneySchema.safeParse(body);

        if (!validated.success) {
            return NextResponse.json(
                { message: "Invalid data", errors: validated.error.flatten() },
                { status: 400 }
            );
        }

        const { origin, transitPoint, destination, trainNumber, departureWindow, availableSeats } = validated.data;
        const creatorId = session.user.id;

        const newJourney = await db.journey.create({
            data: {
                creatorId,
                origin,
                transitPoint,
                destination,
                trainNumber: trainNumber || null,
                departureWindow: new Date(departureWindow),
                availableSeats,
                status: "OPEN",
            },
        });

        return NextResponse.json({ message: "Journey created", journey: newJourney }, { status: 201 });
    } catch (error) {
        console.error("Create Journey Error:", error);
        return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
    }
}

export async function GET(req: Request) {
    try {
        const session = await auth();

        if (!session || !session.user?.id) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }

        const currentUserId = session.user.id;
        const { searchParams } = new URL(req.url);
        const transitPoint = searchParams.get("transitPoint");
        const trainNumber = searchParams.get("trainNumber");
        const destination = searchParams.get("destination");

        const whereClause: Prisma.JourneyWhereInput = {
            status: "OPEN",
            ...(transitPoint && { transitPoint: { contains: transitPoint } }),
            ...(trainNumber && { trainNumber: { contains: trainNumber } }),
            ...(destination && { destination: { contains: destination } }),
        };

        const journeys = await db.journey.findMany({
            where: whereClause,
            orderBy: { departureWindow: "asc" },
            include: {
                creator: true,
                requests: true,
            },
        });

        // Privacy masking: strip sensitive personal info unless querying user is the creator
        // or has an ACCEPTED request for this journey.
        const maskedJourneys = journeys.map((journey) => {
            const isCreator = journey.creatorId === currentUserId;
            const hasAcceptedRequest = journey.requests.some(
                (req) => req.requesterId === currentUserId && req.status === "ACCEPTED"
            );
            const canViewFullDetails = isCreator || hasAcceptedRequest;

            const userRequestStatus = journey.requests.find(
                (req) => req.requesterId === currentUserId
            )?.status || null;

            return {
                id: journey.id,
                creatorId: journey.creatorId,
                origin: journey.origin,
                transitPoint: journey.transitPoint,
                destination: journey.destination,
                trainNumber: journey.trainNumber,
                departureWindow: journey.departureWindow,
                availableSeats: journey.availableSeats,
                status: journey.status,
                createdAt: journey.createdAt,
                updatedAt: journey.updatedAt,
                requestsCount: journey.requests.length,
                userRequestStatus,
                creator: canViewFullDetails
                    ? {
                          id: journey.creator.id,
                          name: journey.creator.name,
                          email: journey.creator.email,
                          image: journey.creator.image,
                          gender: journey.creator.gender,
                          bio: journey.creator.bio,
                          university: journey.creator.university,
                          isVerified: journey.creator.isVerified,
                      }
                    : {
                          name: journey.creator.name,
                          gender: journey.creator.gender,
                          university: journey.creator.university,
                          isVerified: journey.creator.isVerified,
                      },
            };
        });

        return NextResponse.json(maskedJourneys, { status: 200 });
    } catch (error) {
        console.error("Fetch Journeys Error:", error);
        return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
    }
}
