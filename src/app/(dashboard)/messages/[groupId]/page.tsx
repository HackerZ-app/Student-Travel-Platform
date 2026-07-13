export const dynamic = "force-dynamic";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ChatInput } from "./chat-input";
import { UserAvatar } from "@/components/ui/user-avatar";

export default async function MessageGroupPage({
    params,
}: {
    params: Promise<{ groupId: string }>;
}) {
    const { groupId } = await params;
    const session = await auth();

    if (!session || !session.user?.id) {
        redirect("/login");
    }

    const userId = session.user.id;

    const group = await db.group.findUnique({
        where: { id: groupId },
        include: {
            trip: true,
            members: {
                include: { user: true },
            },
            messages: {
                orderBy: { createdAt: "asc" },
                include: {
                    sender: true,
                },
            },
        },
    });

    if (!group) {
        return notFound();
    }

    const isMember = group.members.some((m) => m.userId === userId);
    if (!isMember) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center h-full min-w-0">
                <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 text-red-600 flex items-center justify-center text-2xl mx-auto mb-3">
                    🚫
                </div>
                <h3 className="text-base font-extrabold tracking-tight text-foreground">Access Denied</h3>
                <p className="text-xs text-muted max-w-xs mt-1 mb-4">
                    You must join this campus journey to participate in the group coordinate thread.
                </p>
                <Link href={`/groups/${group.tripId}`}>
                    <Button size="sm">View Journey Details</Button>
                </Link>
            </div>
        );
    }

    const origin = group.trip?.origin || "Origin";
    const destination = group.trip?.destination || "Destination";
    const displayMode = group.trip?.transportMode || group.trip?.mode || "Trip";
    const tripDate = group.trip?.date
        ? new Date(group.trip.date).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" })
        : "Scheduled";

    return (
        <div className="flex-1 flex flex-col h-full min-h-0 min-w-0 bg-card">
            {/* Chat Thread Header */}
            <div className="p-4 border-b border-[var(--border)] bg-surface/80 backdrop-blur-md flex flex-wrap items-center justify-between gap-3 shrink-0 min-w-0">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-primary/15 text-primary border border-primary/20 shrink-0 uppercase tracking-tight">
                        {displayMode}
                    </span>
                    <div className="min-w-0 flex-1">
                        <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-foreground leading-tight truncate">
                            {origin} <span className="text-primary mx-1">→</span> {destination}
                        </h2>
                        <p className="text-xs text-muted mt-0.5 font-medium truncate">
                            🗓️ {tripDate} {group.trip?.time ? `• ⏰ ${group.trip.time}` : ""} • 👥 {group.members.length} {group.members.length === 1 ? "Member" : "Members"}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    <Link href={`/groups/${group.tripId}`}>
                        <Button variant="outline" size="sm" className="h-9 text-xs font-semibold shadow-sm hover:border-primary/50 transition-all">
                            Trip Details ℹ️
                        </Button>
                    </Link>
                </div>
            </div>

            {/* Messages Scrolling Pane */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-background/50 min-h-0">
                {group.messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center py-12 text-muted">
                        <span className="text-3xl mb-2">👋</span>
                        <h4 className="text-sm font-extrabold tracking-tight text-foreground">Welcome to the Journey Chat!</h4>
                        <p className="text-xs max-w-xs mt-1">
                            Start the conversation by coordinating your meetup point or sharing campus contact numbers.
                        </p>
                    </div>
                ) : (
                    group.messages.map((msg) => {
                        const isMe = msg.senderId === userId;
                        const senderName = msg.sender?.name || "Peer Traveler";
                        const senderDomain = msg.sender?.email
                            ? msg.sender.email.split("@")[1]
                            : (msg.sender?.university || "campus.edu");

                        return (
                            <div
                                key={msg.id}
                                className={`flex gap-3 min-w-0 ${isMe ? "justify-end" : "justify-start"}`}
                            >
                                {!isMe && (
                                    <UserAvatar
                                        name={senderName}
                                        image={msg.sender?.image}
                                        university={senderDomain}
                                        size="md"
                                        profileId={msg.senderId}
                                        className="mt-0.5"
                                    />
                                )}

                                <div className={`flex flex-col max-w-[80%] sm:max-w-[65%] min-w-0 ${isMe ? "items-end" : "items-start"}`}>
                                    {!isMe && (
                                        <div className="flex items-baseline gap-2 mb-1 px-1 min-w-0">
                                            <Link href={`/profile/${msg.senderId}`} className="text-xs font-extrabold tracking-tight text-foreground hover:text-primary transition-colors truncate">
                                                {senderName}
                                            </Link>
                                            <span className="text-[10px] text-muted truncate">
                                                @{senderDomain}
                                            </span>
                                        </div>
                                    )}

                                    <div
                                        className={`px-4 py-3 rounded-2xl text-sm leading-relaxed break-words w-full ${
                                            isMe
                                                ? "bg-primary text-primary-foreground rounded-tr-sm font-medium shadow-md"
                                                : "bg-surface text-foreground border border-[var(--border)] rounded-tl-sm shadow-sm"
                                        }`}
                                    >
                                        {msg.content}
                                    </div>

                                    <span className="text-[10px] text-muted mt-1 px-1">
                                        {new Date(msg.createdAt).toLocaleTimeString([], {
                                            hour: "2-digit",
                                            minute: "2-digit",
                                        })}
                                    </span>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            {/* Bottom Input Area */}
            <div className="p-4 border-t border-[var(--border)] bg-surface/80 backdrop-blur-md shrink-0">
                <ChatInput groupId={group.id} />
            </div>
        </div>
    );
}
