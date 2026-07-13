export const dynamic = "force-dynamic";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import Link from "next/link";
import { JoinTripButton } from "./join-button";

export default async function GroupPage({ params }: { params: Promise<{ id: string }> }) {
    const { id: tripId } = await params;
    const session = await auth();

    const trip = await db.trip.findUnique({
        where: { id: tripId },
        include: {
            user: true,
            group: {
                include: {
                    members: {
                        include: { user: true },
                        orderBy: { joinedAt: "asc" },
                    },
                },
            },
        },
    });

    if (!trip) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center">
                <Card className="max-w-md w-full p-8 shadow-md border border-[var(--border)] bg-card">
                    <div className="w-14 h-14 rounded-full bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 flex items-center justify-center text-2xl mx-auto mb-4">
                        ⚠️
                    </div>
                    <h2 className="text-xl font-bold text-foreground">Trip Not Found</h2>
                    <p className="text-xs text-muted mt-2 mb-6">
                        The journey you are looking for does not exist, has been cancelled, or the link is invalid.
                    </p>
                    <Link href="/journeys">
                        <Button className="w-full">Back to Explore Feed</Button>
                    </Link>
                </Card>
            </div>
        );
    }

    const isOrganizer = trip.userId === session?.user?.id;
    const isGroupMember = trip.group?.members.some(
        (m) => m.userId === session?.user?.id
    );
    const isMemberOrOrganizer = isOrganizer || isGroupMember;

    const displayMode = trip.transportMode || trip.mode || "Cab";
    const notes = trip.notes || trip.description || "No additional notes provided by the organizer.";
    const organizerName = trip.user?.name || "Campus Student";
    const organizerDomain = trip.user?.email ? trip.user.email.split("@")[1] : (trip.user?.university || "srmap.edu.in");

    // Combine members safely (fallback to trip creator if group/members are not yet synced)
    const membersList = trip.group?.members && trip.group.members.length > 0
        ? trip.group.members
        : [
              {
                  id: "organizer-fallback",
                  role: "ADMIN",
                  joinedAt: trip.createdAt,
                  user: trip.user,
              },
          ];

    return (
        <div className="flex flex-col gap-8 pb-12">
            {/* Top Navigation Bar & Breadcrumbs */}
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
                <div className="flex items-center gap-2 text-sm">
                    <Link href="/journeys" className="text-muted hover:text-foreground transition-colors">
                        Explore Feed
                    </Link>
                    <span className="text-muted">/</span>
                    <span className="font-semibold text-foreground">Journey Details</span>
                </div>
                <Link href="/journeys">
                    <Button variant="ghost" size="sm">
                        ← Back to Feed
                    </Button>
                </Link>
            </div>

            {/* Main Content Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                {/* Left Column: Deep Details */}
                <div className="lg:col-span-2 flex flex-col gap-6">
                    <Card className="shadow-sm border border-[var(--border)] bg-card rounded-2xl overflow-hidden">
                        <CardHeader className="p-6 bg-surface border-b border-[var(--border)]">
                            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                                <span className="inline-flex items-center px-3.5 py-1 rounded-full text-xs font-extrabold tracking-wide bg-primary/15 text-primary border border-primary/20 uppercase">
                                    {displayMode} Journey
                                </span>
                                <div className="flex items-center gap-2 text-xs font-semibold text-muted bg-card px-3 py-1.5 rounded-lg border border-[var(--border)]">
                                    <span>🗓️ {new Date(trip.date).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" })}</span>
                                    {trip.time && <span>• ⏰ {trip.time}</span>}
                                </div>
                            </div>

                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-3">
                                <div className="space-y-1">
                                    <p className="text-xs uppercase font-bold tracking-wider text-muted">Departure From</p>
                                    <h1 className="text-2xl sm:text-3xl font-black text-foreground">{trip.origin}</h1>
                                </div>
                                <div className="hidden sm:flex items-center justify-center px-4 text-primary font-bold text-2xl">
                                    →
                                </div>
                                <div className="space-y-1 sm:text-right">
                                    <p className="text-xs uppercase font-bold tracking-wider text-muted">Arrival At</p>
                                    <h1 className="text-2xl sm:text-3xl font-black text-foreground">{trip.destination}</h1>
                                </div>
                            </div>
                        </CardHeader>

                        <CardContent className="p-6 space-y-6">
                            {/* Organizer Spotlight */}
                            <div className="flex items-center justify-between p-4 rounded-xl bg-surface border border-[var(--border)]">
                                <div className="flex items-center gap-3">
                                    <div className="w-11 h-11 rounded-full bg-primary/20 flex items-center justify-center font-bold text-primary text-base">
                                        {organizerName[0]?.toUpperCase() || "O"}
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <p className="text-sm font-bold text-foreground">{organizerName}</p>
                                            <span className="text-[10px] bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-200 font-semibold px-1.5 py-0.5 rounded">
                                                Organizer
                                            </span>
                                        </div>
                                        <p className="text-xs text-muted mt-0.5">
                                            Verified Campus Student • @{organizerDomain}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Organizer Notes / Description Scrolling Box */}
                            <div className="space-y-2">
                                <h3 className="text-sm font-bold uppercase tracking-wider text-muted">
                                    Organizer Notes & Instructions
                                </h3>
                                <div className="p-4 rounded-xl bg-surface border border-[var(--border)]/80 max-h-48 overflow-y-auto text-sm text-foreground leading-relaxed">
                                    {notes}
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Right Column: Active Co-Travelers Widget & Action Block */}
                <div className="lg:col-span-1 flex flex-col gap-6">
                    {/* Conditional Action Button Block */}
                    <Card className="shadow-sm border border-[var(--border)] bg-card rounded-2xl p-6 flex flex-col items-center text-center">
                        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-2xl mb-3">
                            {isMemberOrOrganizer ? "💬" : "🎒"}
                        </div>
                        <h3 className="text-lg font-bold text-foreground">
                            {isOrganizer
                                ? "You are organizing this journey"
                                : isGroupMember
                                ? "You are a co-traveler on this trip"
                                : "Join this Campus Journey"}
                        </h3>
                        <p className="text-xs text-muted mt-1 mb-5 leading-normal">
                            {isMemberOrOrganizer
                                ? "Access your group communication hub to coordinate pickup details, timings, and payments."
                                : "Join this travel group to connect directly with the organizer and co-travelers."}
                        </p>

                        {isMemberOrOrganizer ? (
                            <Link href="/messages" className="w-full">
                                <Button className="w-full h-11 text-base font-semibold shadow-md">
                                    Go to Message Hub →
                                </Button>
                            </Link>
                        ) : (
                            <JoinTripButton tripId={trip.id} />
                        )}
                    </Card>

                    {/* Active Co-Travelers Widget */}
                    <Card className="shadow-sm border border-[var(--border)] bg-card rounded-2xl overflow-hidden">
                        <CardHeader className="p-5 pb-3 border-b border-[var(--border)] bg-surface flex flex-row items-center justify-between">
                            <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">
                                Active Co-Travelers
                            </h3>
                            <span className="text-xs font-bold bg-primary/15 text-primary px-2.5 py-0.5 rounded-full">
                                {membersList.length} {membersList.length === 1 ? "Member" : "Members"}
                            </span>
                        </CardHeader>
                        <CardContent className="p-5 space-y-3.5 max-h-80 overflow-y-auto">
                            {membersList.map((member) => {
                                const memberName = member.user?.name || "Campus Peer";
                                const memberDomain = member.user?.email
                                    ? member.user.email.split("@")[1]
                                    : (member.user?.university || "srmap.edu.in");
                                const isMemberAdmin = member.role === "ADMIN" || member.user?.id === trip.userId;

                                return (
                                    <div
                                        key={member.id}
                                        className="flex items-center justify-between p-2.5 rounded-lg bg-surface border border-[var(--border)]/60 hover:border-primary/30 transition-all"
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-xs font-bold text-foreground shrink-0">
                                                {memberName[0]?.toUpperCase() || "P"}
                                            </div>
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1.5">
                                                    <p className="text-xs font-bold text-foreground truncate">
                                                        {memberName}
                                                    </p>
                                                    {isMemberAdmin && (
                                                        <span className="text-[9px] bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200 font-extrabold px-1 py-0.2 rounded">
                                                            HOST
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-[10px] text-muted truncate">
                                                    @{memberDomain}
                                                </p>
                                            </div>
                                        </div>
                                        <span className="text-[11px] font-semibold text-muted bg-card px-2 py-0.5 rounded border border-[var(--border)]">
                                            {isMemberAdmin ? "Organizer" : "Co-Traveler"}
                                        </span>
                                    </div>
                                );
                            })}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
