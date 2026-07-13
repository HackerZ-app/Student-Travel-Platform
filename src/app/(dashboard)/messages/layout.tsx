export const dynamic = "force-dynamic";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import Link from "next/link";
import { redirect } from "next/navigation";
import { UserAvatar } from "@/components/ui/user-avatar";

export default async function MessagesLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const session = await auth();
    if (!session || !session.user?.id) {
        redirect("/login");
    }

    const userId = session.user.id;

    const userGroups = await db.group.findMany({
        where: {
            members: {
                some: {
                    userId: userId,
                },
            },
        },
        orderBy: {
            updatedAt: "desc",
        },
        include: {
            trip: true,
            members: {
                include: {
                    user: true,
                },
            },
            messages: {
                orderBy: {
                    createdAt: "desc",
                },
                take: 1,
            },
        },
    });

    return (
        <div className="h-[calc(100vh-5rem)] flex overflow-hidden rounded-xl border border-[var(--border)] bg-background shadow-lg">
            {/* Fixed Left Sidebar: Active Journey Groups */}
            <aside className="w-80 shrink-0 border-r border-[var(--border)] bg-surface/50 flex flex-col">
                <div className="p-4 border-b border-[var(--border)] bg-card/60 flex items-center justify-between shrink-0">
                    <div>
                        <h2 className="text-base font-extrabold tracking-tight text-foreground flex items-center gap-2">
                            <span>💬</span> Message Hub
                        </h2>
                        <p className="text-[11px] text-muted mt-0.5">
                            Coordinate with co-travelers
                        </p>
                    </div>
                    <span className="text-xs font-bold bg-primary/15 text-primary px-2.5 py-1 rounded-full shrink-0">
                        {userGroups.length}
                    </span>
                </div>

                <div className="flex-1 overflow-y-auto p-2 space-y-1.5 min-h-0">
                    {userGroups.length === 0 ? (
                        <div className="p-6 text-center text-muted text-xs flex flex-col items-center justify-center h-48">
                            <span className="text-2xl mb-2">🎒</span>
                            <p className="font-semibold text-foreground">No active group chats</p>
                            <p className="mt-1">Join or host a journey to start coordinating here.</p>
                            <Link href="/journeys" className="mt-3 text-primary font-bold hover:underline">
                                Browse Explore Feed →
                            </Link>
                        </div>
                    ) : (
                        userGroups.map((group) => {
                            const origin = group.trip?.origin || "Origin";
                            const destination = group.trip?.destination || "Destination";
                            const tripDate = group.trip?.date
                                ? new Date(group.trip.date).toLocaleDateString([], { month: "short", day: "numeric" })
                                : "Scheduled";
                            const latestMessage = group.messages[0]?.content || "No messages yet. Say hello!";
                            const displayMode = group.trip?.transportMode || group.trip?.mode || "Trip";
                            
                            // Find organizer or peer member for avatar badge
                            const organizerMember = group.members.find(m => m.role === "ADMIN") || group.members[0];

                            return (
                                <Link
                                    key={group.id}
                                    href={`/messages/${group.id}`}
                                    className="block p-3 rounded-xl border border-transparent hover:border-[var(--border)] hover:bg-card/80 transition-all group min-w-0"
                                >
                                    <div className="flex items-center justify-between gap-2 mb-1 min-w-0">
                                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-primary/10 text-primary shrink-0 tracking-tight">
                                            {displayMode}
                                        </span>
                                        <span className="text-[10px] font-semibold text-muted shrink-0">
                                            🗓️ {tripDate}
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-2 min-w-0 my-1">
                                        {organizerMember?.user && (
                                            <UserAvatar
                                                name={organizerMember.user.name}
                                                image={organizerMember.user.image}
                                                university={organizerMember.user.email?.split("@")[1] || organizerMember.user.university}
                                                size="sm"
                                            />
                                        )}
                                        <h3 className="text-sm font-bold text-foreground leading-tight tracking-tight truncate group-hover:text-primary transition-colors min-w-0 flex-1">
                                            {origin} → {destination}
                                        </h3>
                                    </div>

                                    <p className="text-xs text-muted truncate mt-1 bg-surface/80 p-1.5 rounded-lg border border-[var(--border)]/40 min-w-0">
                                        {latestMessage}
                                    </p>

                                    <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-[var(--border)]/40 text-[11px] text-muted font-medium">
                                        <span>👥 {group.members.length} {group.members.length === 1 ? "Traveler" : "Travelers"}</span>
                                        <span className="text-primary opacity-0 group-hover:opacity-100 transition-opacity font-bold">
                                            Open →
                                        </span>
                                    </div>
                                </Link>
                            );
                        })
                    )}
                </div>
            </aside>

            {/* Main Content Area */}
            <main className="flex-1 flex flex-col min-w-0 bg-card">
                {children}
            </main>
        </div>
    );
}
