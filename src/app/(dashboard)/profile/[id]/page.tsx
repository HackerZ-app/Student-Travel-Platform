export const dynamic = "force-dynamic";

import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import { UserAvatar } from "@/components/ui/user-avatar";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import Link from "next/link";
import { Button } from "@/components/ui/button";

interface TravelHistoryItem {
    id: string;
    origin: string;
    destination: string;
    date: Date;
    time?: string | null;
    mode: string;
    role: "Organizer" | "Co-traveler";
    link: string;
    notes?: string | null;
}

export default async function ProfilePage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;

    const user = await db.user.findUnique({
        where: { id },
        include: {
            trips: {
                orderBy: { date: "desc" },
            },
            createdJourneys: {
                orderBy: { departureWindow: "desc" },
            },
            memberships: {
                include: {
                    group: {
                        include: {
                            trip: true,
                        },
                    },
                },
            },
            requests: {
                where: { status: "ACCEPTED" },
                include: {
                    journey: true,
                },
            },
        },
    });

    if (!user) {
        return notFound();
    }

    const domain = user.email ? user.email.split("@")[1] : (user.university || "campus.edu");
    const universityDisplay = user.university || domain.toUpperCase();

    // Compile Recent Travel History
    const historyMap = new Map<string, TravelHistoryItem>();

    // 1. Organizer: Trips
    for (const trip of user.trips) {
        historyMap.set(`trip-${trip.id}`, {
            id: trip.id,
            origin: trip.origin,
            destination: trip.destination,
            date: new Date(trip.date),
            time: trip.time,
            mode: trip.transportMode || trip.mode || "Cab",
            role: "Organizer",
            link: `/groups/${trip.id}`,
            notes: trip.notes || trip.description,
        });
    }

    // 2. Organizer: Created Journeys
    for (const journey of user.createdJourneys) {
        historyMap.set(`journey-${journey.id}`, {
            id: journey.id,
            origin: journey.origin,
            destination: journey.destination,
            date: new Date(journey.departureWindow),
            mode: "Train / Transit",
            role: "Organizer",
            link: `/journeys/${journey.id}`,
            notes: journey.trainNumber ? `Train: ${journey.trainNumber}` : `Transit: ${journey.transitPoint}`,
        });
    }

    // 3. Member: Joined Group Trips
    for (const membership of user.memberships) {
        if (membership.group?.trip && !historyMap.has(`trip-${membership.group.trip.id}`)) {
            const trip = membership.group.trip;
            historyMap.set(`trip-${trip.id}`, {
                id: trip.id,
                origin: trip.origin,
                destination: trip.destination,
                date: new Date(trip.date),
                time: trip.time,
                mode: trip.transportMode || trip.mode || "Cab",
                role: membership.role === "ADMIN" ? "Organizer" : "Co-traveler",
                link: `/groups/${trip.id}`,
                notes: trip.notes || trip.description,
            });
        }
    }

    // 4. Member: Accepted Journey Requests
    for (const req of user.requests) {
        if (req.journey && !historyMap.has(`journey-${req.journey.id}`)) {
            const journey = req.journey;
            historyMap.set(`journey-${journey.id}`, {
                id: journey.id,
                origin: journey.origin,
                destination: journey.destination,
                date: new Date(journey.departureWindow),
                mode: "Train / Transit",
                role: "Co-traveler",
                link: `/journeys/${journey.id}`,
                notes: journey.trainNumber ? `Train: ${journey.trainNumber}` : `Transit: ${journey.transitPoint}`,
            });
        }
    }

    const travelHistory = Array.from(historyMap.values()).sort(
        (a, b) => b.date.getTime() - a.date.getTime()
    );

    return (
        <div className="flex flex-col gap-10 pb-16">
            {/* Premium Profile Header */}
            <div className="relative">
                {/* Large Banner Background */}
                <div className="h-48 sm:h-64 w-full rounded-3xl bg-gradient-to-br from-blue-600 via-indigo-700 to-slate-900 relative overflow-hidden shadow-md border border-[var(--border)] flex items-end justify-end p-6">
                    <div className="absolute inset-0 bg-black/10 backdrop-blur-[2px]" />
                    {user.isVerified && (
                        <span className="relative z-10 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-white/20 text-white backdrop-blur-md border border-white/30 shadow-sm tracking-tight">
                            ✓ Verified Student Identity
                        </span>
                    )}
                </div>

                {/* Overlapping Prominent Circular Avatar & User Details */}
                <div className="-mt-14 sm:-mt-16 px-6 sm:px-10 relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
                    <div className="flex flex-col sm:flex-row sm:items-end gap-5">
                        <UserAvatar
                            name={user.name}
                            image={user.image}
                            university={domain}
                            size="xl"
                            className="border-4 border-background shadow-2xl bg-surface shrink-0"
                        />
                        <div className="space-y-1 mb-1">
                            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground leading-tight">
                                {user.name || "Campus Traveler"}
                            </h1>
                            <div className="flex flex-wrap items-center gap-2 text-sm text-muted font-medium">
                                <span>📧 {user.email}</span>
                                <span>•</span>
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-primary/15 text-primary text-xs font-bold border border-primary/20 tracking-tight uppercase">
                                    🎓 {universityDisplay}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <Link href="/messages">
                            <Button className="shadow-sm font-semibold rounded-xl">
                                Send Message 💬
                            </Button>
                        </Link>
                    </div>
                </div>

                {/* Bio & Stats Overview */}
                <div className="mt-8 px-2 sm:px-4 grid grid-cols-1 md:grid-cols-4 gap-4">
                    <Card className="md:col-span-2 rounded-2xl border border-[var(--border)] bg-card shadow-sm p-5">
                        <h3 className="text-xs font-extrabold uppercase tracking-tight text-muted mb-2">
                            About Traveler
                        </h3>
                        <p className="text-sm text-foreground leading-relaxed">
                            {user.bio || `Passionate student at ${universityDisplay} actively coordinating safe campus trips and sharing rides with peer co-travelers.`}
                        </p>
                    </Card>

                    <Card className="rounded-2xl border border-[var(--border)] bg-card shadow-sm p-5 flex flex-col justify-center items-center text-center">
                        <span className="text-3xl font-extrabold tracking-tight text-primary">
                            {travelHistory.length}
                        </span>
                        <span className="text-xs font-bold text-muted uppercase tracking-tight mt-1">
                            Total Journeys
                        </span>
                    </Card>

                    <Card className="rounded-2xl border border-[var(--border)] bg-card shadow-sm p-5 flex flex-col justify-center items-center text-center">
                        <span className="text-3xl font-extrabold tracking-tight text-foreground">
                            {new Date(user.createdAt).getFullYear()}
                        </span>
                        <span className="text-xs font-bold text-muted uppercase tracking-tight mt-1">
                            Member Since
                        </span>
                    </Card>
                </div>
            </div>

            {/* Recent Travel History Grid */}
            <div className="space-y-5 px-2 sm:px-4">
                <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
                    <div>
                        <h2 className="text-2xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
                            <span>🗺️</span> Recent Travel History
                        </h2>
                        <p className="text-xs text-muted mt-0.5">
                            Past and upcoming journeys where {user.name?.split(" ")[0] || "this user"} participated as organizer or co-traveler.
                        </p>
                    </div>
                    <span className="text-xs font-bold px-3 py-1 rounded-full bg-surface border border-[var(--border)] text-muted">
                        {travelHistory.length} {travelHistory.length === 1 ? "Trip" : "Trips"}
                    </span>
                </div>

                {travelHistory.length === 0 ? (
                    <Card className="p-12 border border-dashed border-[var(--border)] bg-card text-center rounded-2xl">
                        <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center text-3xl mx-auto mb-3">
                            🎒
                        </div>
                        <h3 className="text-lg font-extrabold tracking-tight text-foreground">No Travel History Yet</h3>
                        <p className="text-xs text-muted max-w-sm mx-auto mt-1 mb-6">
                            This student hasn&apos;t organized or joined any journeys on the platform yet. Check back soon!
                        </p>
                        <Link href="/journeys">
                            <Button size="sm">Browse Explore Feed</Button>
                        </Link>
                    </Card>
                ) : (
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {travelHistory.map((item) => (
                            <Card
                                key={item.id}
                                className="flex flex-col justify-between shadow-sm hover:shadow-md hover:border-primary/50 transition-all duration-200 border border-[var(--border)] bg-card rounded-2xl overflow-hidden group"
                            >
                                <CardHeader className="p-5 pb-3">
                                    <div className="flex items-center justify-between gap-2 mb-3">
                                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-primary/15 text-primary border border-primary/20 tracking-tight uppercase">
                                            {item.mode}
                                        </span>
                                        <span className={`text-xs font-bold px-2.5 py-0.5 rounded-md border ${
                                            item.role === "Organizer"
                                                ? "bg-amber-500/10 text-amber-500 border-amber-500/20"
                                                : "bg-surface text-muted border-[var(--border)]"
                                        }`}>
                                            {item.role === "Organizer" ? "👑 Organizer" : "👥 Co-traveler"}
                                        </span>
                                    </div>

                                    <h3 className="text-lg font-extrabold tracking-tight text-foreground leading-snug">
                                        {item.origin} <span className="text-primary mx-1">→</span> {item.destination}
                                    </h3>
                                </CardHeader>

                                <CardContent className="p-5 pt-0 flex flex-col justify-between flex-1 gap-4">
                                    {item.notes && (
                                        <p className="text-xs text-muted line-clamp-2 bg-surface p-3 rounded-xl border border-[var(--border)]/60">
                                            &ldquo;{item.notes}&rdquo;
                                        </p>
                                    )}

                                    <div className="flex items-center justify-between pt-3 border-t border-[var(--border)] text-xs">
                                        <span className="text-muted font-medium">
                                            🗓️ {item.date.toLocaleDateString()}{item.time ? ` • ${item.time}` : ""}
                                        </span>

                                        <Link href={item.link}>
                                            <Button size="sm" variant="secondary" className="h-8 text-xs font-semibold px-3.5 rounded-lg group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                                                View Route →
                                            </Button>
                                        </Link>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
