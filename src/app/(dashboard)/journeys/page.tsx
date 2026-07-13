export const dynamic = "force-dynamic";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import { ExploreFeedClient } from "./explore-client";

export default async function JourneysPage() {
    const session = await auth();

    const trips = await db.trip.findMany({
        orderBy: { date: "asc" },
        include: {
            user: {
                select: {
                    id: true,
                    name: true,
                    email: true,
                    image: true,
                    university: true,
                },
            },
        },
    });

    const serializedTrips = trips.map((trip) => ({
        ...trip,
        date: trip.date.toISOString(),
        createdAt: trip.createdAt.toISOString(),
        updatedAt: trip.updatedAt.toISOString(),
    }));

    return (
        <ExploreFeedClient
            trips={serializedTrips}
            currentUser={
                session?.user
                    ? {
                          id: session.user.id || "",
                          name: session.user.name || "Student",
                          email: session.user.email || "",
                      }
                    : null
            }
        />
    );
}
