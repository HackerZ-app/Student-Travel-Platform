export const dynamic = "force-dynamic";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import Link from "next/link";

export default async function DashboardPage() {
    const session = await auth();
    const userId = session?.user?.id;
    const now = new Date();

    const [upcomingTripsCount, activeChatsCount, recentTrips] = await Promise.all([
        userId
            ? db.trip.count({
                  where: {
                      userId: userId,
                      date: { gte: now },
                  },
              })
            : Promise.resolve(0),
        userId
            ? db.groupMember.count({
                  where: {
                      userId: userId,
                  },
              })
            : Promise.resolve(0),
        db.trip.findMany({
            take: 3,
            orderBy: { createdAt: "desc" },
            include: {
                user: {
                    select: { name: true, image: true, university: true, email: true },
                },
            },
        }),
    ]);

    return (
        <div className="flex flex-col gap-8">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
                    <p className="text-muted">Welcome back, {session?.user?.name || "Student"}!</p>
                </div>
                <div className="flex items-center gap-3">
                    <Link href="/journeys">
                        <Button variant="outline">Explore Feed</Button>
                    </Link>
                    <Link href="/post-trip">
                        <Button>Create Journey</Button>
                    </Link>
                </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card className="shadow-sm border border-[var(--border)] bg-card hover:shadow-md transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                        <h3 className="text-sm font-medium text-muted">Upcoming Trips</h3>
                        <span className="text-xl font-bold text-primary">✈️</span>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-extrabold">{upcomingTripsCount}</div>
                        <p className="text-xs text-muted mt-1">Scheduled journeys ahead</p>
                    </CardContent>
                </Card>

                <Card className="shadow-sm border border-[var(--border)] bg-card hover:shadow-md transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                        <h3 className="text-sm font-medium text-muted">Active Chats</h3>
                        <span className="text-xl font-bold text-primary">💬</span>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-extrabold">{activeChatsCount}</div>
                        <p className="text-xs text-muted mt-1">Ongoing group conversations</p>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
                <Card className="col-span-1 shadow-sm border border-[var(--border)]">
                    <CardHeader className="flex flex-row items-center justify-between pb-4 border-b border-[var(--border)]">
                        <div>
                            <h3 className="text-lg font-semibold">Recent Activity</h3>
                            <p className="text-xs text-muted">Latest trips posted on CampusGo</p>
                        </div>
                        <Link href="/journeys" className="text-xs font-medium text-primary hover:underline">
                            View all
                        </Link>
                    </CardHeader>
                    <CardContent className="pt-4 space-y-4">
                        {recentTrips.length === 0 ? (
                            <p className="text-sm text-muted py-6 text-center">No recent activity found. Be the first to post!</p>
                        ) : (
                            recentTrips.map((trip) => {
                                const driverName = trip.user?.name || "Student";
                                const collegeDomain = trip.user?.email ? trip.user.email.split("@")[1] : (trip.user?.university || "campus.edu");
                                const displayMode = trip.transportMode || trip.mode || "Trip";

                                return (
                                    <div
                                        key={trip.id}
                                        className="flex items-center justify-between p-3 rounded-lg border border-[var(--border)] bg-surface hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary text-sm">
                                                {driverName[0]?.toUpperCase() || "U"}
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <p className="text-sm font-semibold text-foreground">{driverName}</p>
                                                    <span className="text-[10px] bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded text-muted">
                                                        @{collegeDomain}
                                                    </span>
                                                </div>
                                                <p className="text-xs font-medium text-foreground mt-0.5">
                                                    {trip.origin} <span className="text-muted mx-1">→</span> {trip.destination}
                                                </p>
                                                <p className="text-[11px] text-muted mt-0.5">
                                                    {new Date(trip.date).toLocaleDateString()} {trip.time ? `• ${trip.time}` : ""}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex flex-col items-end gap-2">
                                            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                                                {displayMode}
                                            </span>
                                            <Link href={`/groups/${trip.id}`}>
                                                <Button size="sm" variant="outline" className="h-7 text-xs px-2.5">
                                                    View
                                                </Button>
                                            </Link>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </CardContent>
                </Card>

                <Card className="col-span-1 shadow-sm border border-[var(--border)]">
                    <CardHeader className="pb-4 border-b border-[var(--border)]">
                        <h3 className="text-lg font-semibold">Recommended for You</h3>
                        <p className="text-xs text-muted">Find peers traveling to your destinations</p>
                    </CardHeader>
                    <CardContent className="pt-6 flex flex-col items-center justify-center text-center py-12">
                        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-2xl mb-3">
                            🧭
                        </div>
                        <h4 className="text-base font-semibold">Ready for your next campus journey?</h4>
                        <p className="text-xs text-muted max-w-xs mt-1 mb-4">
                            Connect with verified students heading to airports, railway stations, or hometowns.
                        </p>
                        <Link href="/journeys">
                            <Button size="sm">Explore All Journeys</Button>
                        </Link>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
