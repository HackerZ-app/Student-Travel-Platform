export const dynamic = "force-dynamic";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import Link from "next/link";
import { redirect } from "next/navigation";
import { UserAvatar } from "@/components/ui/user-avatar";
import { DeleteTripButton } from "@/components/ui/delete-trip-button";

export default async function MyJourneysPage() {
    const session = await auth();
    if (!session || !session.user?.id) {
        redirect("/login");
    }

    const userId = session.user.id;

    // Fetch organized trips and joined trips in parallel
    const [organizedTrips, joinedTrips] = await Promise.all([
        db.trip.findMany({
            where: {
                userId: userId,
            },
            orderBy: {
                date: "desc",
            },
            include: {
                user: true,
                group: {
                    include: {
                        members: true,
                    },
                },
            },
        }),
        db.trip.findMany({
            where: {
                userId: { not: userId },
                group: {
                    members: {
                        some: {
                            userId: userId,
                        },
                    },
                },
            },
            orderBy: {
                date: "desc",
            },
            include: {
                user: true,
                group: {
                    include: {
                        members: true,
                    },
                },
            },
        }),
    ]);

    return (
        <div className="flex flex-col gap-10 pb-16">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border)] pb-6">
                <div>
                    <h1 className="text-3xl font-extrabold tracking-tight text-foreground">My Journeys</h1>
                    <p className="text-sm text-muted mt-1">
                        Manage all the campus trips you are hosting or have joined as a co-traveler.
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <Link href="/journeys">
                        <Button variant="outline" size="sm" className="font-semibold rounded-xl">
                            Explore Feed
                        </Button>
                    </Link>
                    <Link href="/post-trip">
                        <Button size="sm" className="shadow-sm font-semibold rounded-xl px-5">
                            Create Journey 🚀
                        </Button>
                    </Link>
                </div>
            </div>

            {/* Section 1: Trips I'm Organizing */}
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <span className="text-xl">👑</span>
                        <h2 className="text-xl font-extrabold tracking-tight text-foreground">
                            Trips I&apos;m Organizing
                        </h2>
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-primary/15 text-primary">
                            {organizedTrips.length}
                        </span>
                    </div>
                </div>

                {organizedTrips.length === 0 ? (
                    <Card className="p-8 border border-dashed border-[var(--border)] bg-card text-center rounded-2xl">
                        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-2xl mx-auto mb-3">
                            🚗
                        </div>
                        <h3 className="text-base font-extrabold tracking-tight text-foreground">You aren&apos;t organizing any trips yet</h3>
                        <p className="text-xs text-muted max-w-sm mx-auto mt-1 mb-5">
                            Heading to the airport, railway station, or home? Post your trip to find co-travelers and split costs.
                        </p>
                        <Link href="/post-trip">
                            <Button size="sm" className="font-semibold rounded-xl">Post a New Trip</Button>
                        </Link>
                    </Card>
                ) : (
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {organizedTrips.map((trip) => {
                            const displayMode = trip.transportMode || trip.mode || "Cab";
                            const notes = trip.notes || trip.description || "No specific notes provided.";
                            const membersCount = trip.group?.members.length || 1;
                            const targetChatId = trip.groupId || trip.group?.id;

                            return (
                                <Card
                                    key={trip.id}
                                    className="flex flex-col justify-between shadow-sm hover:shadow-md hover:border-primary/50 transition-all duration-200 border border-[var(--border)] bg-card rounded-2xl overflow-hidden group"
                                >
                                    <CardHeader className="p-5 pb-3">
                                        <div className="flex items-center justify-between gap-2 mb-3">
                                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-primary/15 text-primary border border-primary/20 uppercase tracking-tight">
                                                {displayMode}
                                            </span>
                                            <span className="text-xs font-semibold text-muted bg-surface px-2.5 py-1 rounded-lg border border-[var(--border)]">
                                                ⏰ {new Date(trip.date).toLocaleDateString()} {trip.time ? `• ${trip.time}` : ""}
                                            </span>
                                        </div>

                                        <h3 className="text-lg font-extrabold tracking-tight text-foreground leading-snug">
                                            {trip.origin} <span className="text-primary mx-1">→</span> {trip.destination}
                                        </h3>
                                    </CardHeader>

                                    <CardContent className="p-5 pt-0 flex flex-col justify-between flex-1 gap-4">
                                        <p className="text-xs text-muted line-clamp-2 bg-surface p-3 rounded-xl border border-[var(--border)]/60">
                                            &ldquo;{notes}&rdquo;
                                        </p>

                                        <div className="flex items-center justify-between pt-3 border-t border-[var(--border)]">
                                            <div className="flex items-center gap-1.5 text-xs font-semibold text-muted">
                                                <span>👥 {membersCount} {membersCount === 1 ? "Traveler" : "Travelers"}</span>
                                                <span className="text-[10px] bg-amber-500/10 text-amber-500 border border-amber-500/20 px-2 py-0.5 rounded-md font-extrabold ml-1 uppercase tracking-tight">
                                                    Host
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <DeleteTripButton tripId={trip.id} />
                                                <Link href={`/groups/${trip.id}`}>
                                                    <Button size="sm" variant="outline" className="h-8 text-xs font-semibold px-2.5 rounded-lg">
                                                        Details
                                                    </Button>
                                                </Link>
                                                {targetChatId && (
                                                    <Link href={`/messages/${targetChatId}`}>
                                                        <Button size="sm" className="h-8 text-xs font-semibold px-3 shadow-sm rounded-lg group-hover:bg-primary transition-colors">
                                                            Go to Chat →
                                                        </Button>
                                                    </Link>
                                                )}
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Section 2: Trips I've Joined */}
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <span className="text-xl">🎒</span>
                        <h2 className="text-xl font-extrabold tracking-tight text-foreground">
                            Trips I&apos;ve Joined
                        </h2>
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-primary/15 text-primary">
                            {joinedTrips.length}
                        </span>
                    </div>
                </div>

                {joinedTrips.length === 0 ? (
                    <Card className="p-8 border border-dashed border-[var(--border)] bg-card text-center rounded-2xl">
                        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-2xl mx-auto mb-3">
                            🧭
                        </div>
                        <h3 className="text-base font-extrabold tracking-tight text-foreground">No joined trips yet</h3>
                        <p className="text-xs text-muted max-w-sm mx-auto mt-1 mb-5">
                            Browse the Explore Feed to discover scheduled journeys by peers heading to your destination.
                        </p>
                        <Link href="/journeys">
                            <Button size="sm" variant="outline" className="font-semibold rounded-xl">Explore All Journeys</Button>
                        </Link>
                    </Card>
                ) : (
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {joinedTrips.map((trip) => {
                            const displayMode = trip.transportMode || trip.mode || "Cab";
                            const notes = trip.notes || trip.description || "No specific notes provided.";
                            const organizerName = trip.user?.name || "Peer Organizer";
                            const organizerDomain = trip.user?.email ? trip.user.email.split("@")[1] : (trip.user?.university || "campus.edu");
                            const targetChatId = trip.groupId || trip.group?.id;

                            return (
                                <Card
                                    key={trip.id}
                                    className="flex flex-col justify-between shadow-sm hover:shadow-md hover:border-primary/50 transition-all duration-200 border border-[var(--border)] bg-card rounded-2xl overflow-hidden group"
                                >
                                    <CardHeader className="p-5 pb-3">
                                        <div className="flex items-center justify-between gap-2 mb-3">
                                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-primary/15 text-primary border border-primary/20 uppercase tracking-tight">
                                                {displayMode}
                                            </span>
                                            <span className="text-xs font-semibold text-muted bg-surface px-2.5 py-1 rounded-lg border border-[var(--border)]">
                                                ⏰ {new Date(trip.date).toLocaleDateString()} {trip.time ? `• ${trip.time}` : ""}
                                            </span>
                                        </div>

                                        <h3 className="text-lg font-extrabold tracking-tight text-foreground leading-snug">
                                            {trip.origin} <span className="text-primary mx-1">→</span> {trip.destination}
                                        </h3>
                                    </CardHeader>

                                    <CardContent className="p-5 pt-0 flex flex-col justify-between flex-1 gap-4">
                                        <p className="text-xs text-muted line-clamp-2 bg-surface p-3 rounded-xl border border-[var(--border)]/60">
                                            &ldquo;{notes}&rdquo;
                                        </p>

                                        <div className="flex items-center justify-between pt-3 border-t border-[var(--border)] gap-2 min-w-0">
                                            <div className="min-w-0 flex-1">
                                                <UserAvatar
                                                    name={organizerName}
                                                    image={trip.user?.image}
                                                    university={organizerDomain}
                                                    size="sm"
                                                    profileId={trip.user?.id}
                                                    showDetails={true}
                                                />
                                            </div>

                                            <div className="flex items-center gap-1.5 shrink-0">
                                                <Link href={`/groups/${trip.id}`}>
                                                    <Button size="sm" variant="outline" className="h-8 text-xs font-semibold px-2.5 rounded-lg">
                                                        Details
                                                    </Button>
                                                </Link>
                                                {targetChatId && (
                                                    <Link href={`/messages/${targetChatId}`}>
                                                        <Button size="sm" className="h-8 text-xs font-semibold px-3 shadow-sm rounded-lg group-hover:bg-primary transition-colors">
                                                            Go to Chat →
                                                        </Button>
                                                    </Link>
                                                )}
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
