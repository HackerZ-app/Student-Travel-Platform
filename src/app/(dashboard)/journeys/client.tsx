"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { createJourneySchema, createRequestSchema } from "@/lib/validations/journey";

interface UserInfo {
    id: string;
    name: string;
    email?: string;
    image?: string | null;
    gender?: string | null;
    bio?: string | null;
    university?: string | null;
    isVerified?: boolean;
}

interface JourneyItem {
    id: string;
    creatorId: string;
    origin: string;
    transitPoint: string;
    destination: string;
    trainNumber?: string | null;
    departureWindow: string;
    availableSeats: number;
    status: "OPEN" | "FULL" | "COMPLETED" | "CANCELLED";
    requestsCount: number;
    userRequestStatus: "PENDING" | "ACCEPTED" | "REJECTED" | "CANCELLED" | null;
    creator: UserInfo;
}

interface JourneyMessageItem {
    id: string;
    content: string;
    journeyId: string;
    senderId: string;
    createdAt: string;
    sender: {
        id: string;
        name: string | null;
        image: string | null;
    };
}

interface JourneysClientProps {
    currentUser: {
        id: string;
        name: string;
        email: string;
    } | null;
}

export function JourneysClient({ currentUser }: JourneysClientProps) {
    const [journeys, setJourneys] = useState<JourneyItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Filters
    const [transitPointFilter, setTransitPointFilter] = useState("");
    const [destinationFilter, setDestinationFilter] = useState("");
    const [trainNumberFilter, setTrainNumberFilter] = useState("");

    // Modal states
    const [isPostModalOpen, setIsPostModalOpen] = useState(false);
    const [selectedJourneyForJoin, setSelectedJourneyForJoin] = useState<JourneyItem | null>(null);
    const [selectedCompanion, setSelectedCompanion] = useState<JourneyItem | null>(null);

    // Chat state & refs for Companion Modal
    const [messages, setMessages] = useState<JourneyMessageItem[]>([]);
    const [newMessage, setNewMessage] = useState("");
    const [isSendingMessage, setIsSendingMessage] = useState(false);
    const chatScrollRef = useRef<HTMLDivElement>(null);

    // Form inputs for Post Journey
    const [postOrigin, setPostOrigin] = useState("");
    const [postTransitPoint, setPostTransitPoint] = useState("");
    const [postDestination, setPostDestination] = useState("");
    const [postTrainNumber, setPostTrainNumber] = useState("");
    const [postDepartureWindow, setPostDepartureWindow] = useState("");
    const [postSeats, setPostSeats] = useState(3);
    const [postFormErrors, setPostFormErrors] = useState<Record<string, string[]>>({});
    const [isSubmittingPost, setIsSubmittingPost] = useState(false);

    // Form inputs for Request Join
    const [joinMessage, setJoinMessage] = useState("");
    const [joinError, setJoinError] = useState<string | null>(null);
    const [isSubmittingJoin, setIsSubmittingJoin] = useState(false);

    const fetchJourneys = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const params = new URLSearchParams();
            if (transitPointFilter.trim()) params.append("transitPoint", transitPointFilter.trim());
            if (destinationFilter.trim()) params.append("destination", destinationFilter.trim());
            if (trainNumberFilter.trim()) params.append("trainNumber", trainNumberFilter.trim());

            const res = await fetch(`/api/journeys?${params.toString()}`);
            if (!res.ok) {
                throw new Error("Failed to load campus journeys");
            }
            const data = await res.json();
            setJourneys(data);
        } catch (err) {
            setError(err instanceof Error ? err.message : "An error occurred fetching journeys");
        } finally {
            setLoading(false);
        }
    }, [transitPointFilter, destinationFilter, trainNumberFilter]);

    useEffect(() => {
        fetchJourneys();
    }, [fetchJourneys]);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        fetchJourneys();
    };

    const handleClearSearch = () => {
        setTransitPointFilter("");
        setDestinationFilter("");
        setTrainNumberFilter("");
    };

    const handleCreateJourney = async (e: React.FormEvent) => {
        e.preventDefault();
        setPostFormErrors({});
        setIsSubmittingPost(true);

        const isoDate = postDepartureWindow ? new Date(postDepartureWindow).toISOString() : "";
        const payload = {
            origin: postOrigin.trim(),
            transitPoint: postTransitPoint.trim(),
            destination: postDestination.trim(),
            trainNumber: postTrainNumber.trim() || undefined,
            departureWindow: isoDate,
            availableSeats: Number(postSeats),
        };

        const validated = createJourneySchema.safeParse(payload);
        if (!validated.success) {
            setPostFormErrors(validated.error.flatten().fieldErrors);
            setIsSubmittingPost(false);
            return;
        }

        try {
            const res = await fetch("/api/journeys", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            if (!res.ok) {
                const errData = await res.json();
                throw new Error(errData.message || "Failed to post journey");
            }

            setIsPostModalOpen(false);
            setPostOrigin("");
            setPostTransitPoint("");
            setPostDestination("");
            setPostTrainNumber("");
            setPostDepartureWindow("");
            setPostSeats(3);
            fetchJourneys();
        } catch (err) {
            alert(err instanceof Error ? err.message : "Failed to create journey");
        } finally {
            setIsSubmittingPost(false);
        }
    };

    const handleRequestJoin = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedJourneyForJoin) return;
        setJoinError(null);
        setIsSubmittingJoin(true);

        const validated = createRequestSchema.safeParse({ message: joinMessage.trim() || undefined });
        if (!validated.success) {
            setJoinError(validated.error.issues[0]?.message || "Invalid message format");
            setIsSubmittingJoin(false);
            return;
        }

        try {
            const res = await fetch("/api/requests", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    journeyId: selectedJourneyForJoin.id,
                    message: joinMessage.trim() || undefined,
                }),
            });

            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.message || "Failed to submit request");
            }

            setSelectedJourneyForJoin(null);
            setJoinMessage("");
            fetchJourneys();
        } catch (err) {
            setJoinError(err instanceof Error ? err.message : "Failed to join journey");
        } finally {
            setIsSubmittingJoin(false);
        }
    };

    // Polling effect for Live Chat
    useEffect(() => {
        if (!selectedCompanion) {
            setMessages([]);
            setNewMessage("");
            return;
        }

        const journeyId = selectedCompanion.id;
        let isMounted = true;

        const fetchMessages = async () => {
            try {
                const res = await fetch(`/api/journeys/${journeyId}/messages`);
                if (res.ok) {
                    const data: JourneyMessageItem[] = await res.json();
                    if (isMounted) {
                        setMessages(data);
                    }
                }
            } catch (err) {
                console.error("Failed to fetch journey messages:", err);
            }
        };

        // Initial fetch
        fetchMessages();

        // Real-time polling every 3 seconds
        const intervalId = setInterval(fetchMessages, 3000);

        return () => {
            isMounted = false;
            clearInterval(intervalId);
        };
    }, [selectedCompanion]);

    // Auto-scroll on new message
    useEffect(() => {
        if (chatScrollRef.current) {
            chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
        }
    }, [messages]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedCompanion || !newMessage.trim() || isSendingMessage || !currentUser) return;

        const content = newMessage.trim();
        setNewMessage("");
        setIsSendingMessage(true);

        // Optimistic UI update
        const optimisticMsg: JourneyMessageItem = {
            id: `temp-${Date.now()}`,
            content,
            journeyId: selectedCompanion.id,
            senderId: currentUser.id,
            createdAt: new Date().toISOString(),
            sender: {
                id: currentUser.id,
                name: currentUser.name,
                image: null,
            },
        };
        setMessages((prev) => [...prev, optimisticMsg]);

        try {
            const res = await fetch(`/api/journeys/${selectedCompanion.id}/messages`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ content }),
            });

            if (res.ok) {
                const savedMsg: JourneyMessageItem = await res.json();
                setMessages((prev) =>
                    prev.map((m) => (m.id === optimisticMsg.id ? savedMsg : m))
                );
            } else {
                setMessages((prev) => prev.filter((m) => m.id !== optimisticMsg.id));
            }
        } catch (err) {
            console.error("Failed to send message:", err);
            setMessages((prev) => prev.filter((m) => m.id !== optimisticMsg.id));
        } finally {
            setIsSendingMessage(false);
        }
    };

    return (
        <div className="flex flex-col gap-8 pb-12">
            {/* Header Area */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-6">
                <div>
                    <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
                        Campus Travel Feed
                    </h1>
                    <p className="text-sm text-muted-foreground mt-1">
                        Find verified campus peers, split cab fares to stations/airports, or coordinate train journeys.
                    </p>
                </div>
                <Button
                    onClick={() => setIsPostModalOpen(true)}
                    className="bg-primary text-primary-foreground hover:opacity-90 font-semibold px-5 py-2.5 shadow-sm"
                >
                    + Post a Journey
                </Button>
            </div>

            {/* Search & Filter Bar */}
            <form onSubmit={handleSearch} className="rounded-xl border border-border/80 bg-card p-4 shadow-sm">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <Input
                        placeholder="Filter by Transit Point (e.g. Railway Station, Airport)"
                        value={transitPointFilter}
                        onChange={(e) => setTransitPointFilter(e.target.value)}
                        className="bg-background"
                    />
                    <Input
                        placeholder="Filter by Destination (e.g. Hometown, City Center)"
                        value={destinationFilter}
                        onChange={(e) => setDestinationFilter(e.target.value)}
                        className="bg-background"
                    />
                    <Input
                        placeholder="Filter by Train/Flight # (e.g. 12627)"
                        value={trainNumberFilter}
                        onChange={(e) => setTrainNumberFilter(e.target.value)}
                        className="bg-background"
                    />
                </div>
                <div className="flex items-center justify-end gap-3 mt-3">
                    {(transitPointFilter || destinationFilter || trainNumberFilter) && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={handleClearSearch}
                            className="text-xs text-muted-foreground hover:text-foreground"
                        >
                            Reset Filters
                        </Button>
                    )}
                    <Button type="submit" size="sm" className="px-6 font-medium">
                        Search Feed
                    </Button>
                </div>
            </form>

            {/* Feed Grid */}
            {loading ? (
                <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                    <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mb-3" />
                    <p className="text-sm font-medium">Loading campus journeys...</p>
                </div>
            ) : error ? (
                <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-center text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-300">
                    <p className="font-semibold">{error}</p>
                    <Button onClick={fetchJourneys} variant="outline" size="sm" className="mt-3">
                        Retry
                    </Button>
                </div>
            ) : journeys.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-16 text-center bg-card/50">
                    <div className="text-4xl mb-3">🚗</div>
                    <h3 className="text-lg font-bold text-foreground">No open journeys found</h3>
                    <p className="text-sm text-muted-foreground max-w-sm mt-1">
                        There are currently no travel plans matching your criteria. Why not post your own and find travel partners?
                    </p>
                    <Button
                        onClick={() => setIsPostModalOpen(true)}
                        variant="outline"
                        size="sm"
                        className="mt-5 font-semibold"
                    >
                        Post a New Journey
                    </Button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {journeys.map((journey) => {
                        const isMyJourney = currentUser?.id === journey.creatorId;
                        const isUnlocked = journey.userRequestStatus === "ACCEPTED" || Boolean(journey.creator.email);

                        return (
                            <Card
                                key={journey.id}
                                className="flex flex-col justify-between overflow-hidden transition-shadow hover:shadow-md border-border/80"
                            >
                                <div>
                                    {/* Card Top Banner */}
                                    <div className="flex items-center justify-between border-b border-border/40 bg-muted/40 px-5 py-3">
                                        <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                            ● {journey.status}
                                        </span>
                                        <span className="text-xs font-semibold text-muted-foreground">
                                            {journey.availableSeats} seat(s) left
                                        </span>
                                    </div>

                                    {/* Route Header */}
                                    <CardHeader className="p-5 pb-3">
                                        <div className="text-xs font-medium uppercase tracking-wider text-primary">
                                            {journey.origin}
                                        </div>
                                        <h3 className="text-xl font-extrabold tracking-tight text-foreground mt-1 flex items-center gap-2">
                                            <span>{journey.transitPoint}</span>
                                            <span className="text-muted-foreground text-sm">➔</span>
                                            <span>{journey.destination}</span>
                                        </h3>
                                    </CardHeader>

                                    {/* Details Content */}
                                    <CardContent className="p-5 pt-0 space-y-4">
                                        <div className="space-y-2 rounded-lg bg-background p-3.5 text-xs text-muted-foreground border border-border/50">
                                            <div className="flex items-center justify-between">
                                                <span className="font-semibold text-foreground">Departure Window:</span>
                                                <span>
                                                    {new Date(journey.departureWindow).toLocaleString([], {
                                                        dateStyle: "medium",
                                                        timeStyle: "short",
                                                    })}
                                                </span>
                                            </div>
                                            {journey.trainNumber && (
                                                <div className="flex items-center justify-between">
                                                    <span className="font-semibold text-foreground">Train / Flight #:</span>
                                                    <span className="font-mono bg-muted px-1.5 py-0.5 rounded text-foreground font-semibold">
                                                        {journey.trainNumber}
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Creator Metadata (Privacy Preserved) */}
                                        <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-sm">
                                                        {(journey.creator.name || "S")[0].toUpperCase()}
                                                    </div>
                                                    <div>
                                                        <div className="text-xs font-bold text-foreground">
                                                            {journey.creator.name || "Verified Student"}
                                                        </div>
                                                        <div className="text-[11px] text-muted-foreground">
                                                            {journey.creator.university || "College Verified"}
                                                        </div>
                                                    </div>
                                                </div>
                                                <span className="rounded bg-background px-2 py-0.5 text-[10px] font-semibold text-muted-foreground border border-border/50">
                                                    {journey.creator.gender || "Student"}
                                                </span>
                                            </div>
                                            {journey.creator.isVerified && (
                                                <div className="mt-2 flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                                                    <span>✓</span>
                                                    <span>Verified Student Identity</span>
                                                </div>
                                            )}
                                        </div>
                                    </CardContent>
                                </div>

                                {/* Action Button Area */}
                                <div className="border-t border-border/60 bg-card p-4 pt-3">
                                    {isMyJourney ? (
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex-1 rounded-md bg-muted px-3 py-2 text-xs font-semibold text-muted-foreground flex items-center justify-between">
                                                <span>👑 Your Posting</span>
                                                <span>{journey.requestsCount} join request(s)</span>
                                            </div>
                                            <Button
                                                onClick={() => setSelectedCompanion(journey)}
                                                size="sm"
                                                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-3"
                                            >
                                                💬 Live Chat
                                            </Button>
                                        </div>
                                    ) : isUnlocked ? (
                                        <Button
                                            onClick={() => setSelectedCompanion(journey)}
                                            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2"
                                        >
                                            💬 Contact Companion (Unlocked)
                                        </Button>
                                    ) : journey.userRequestStatus === "PENDING" ? (
                                        <Button disabled className="w-full bg-muted text-muted-foreground font-semibold text-xs py-2 cursor-not-allowed">
                                            ⏳ Requested (Pending Acceptance)
                                        </Button>
                                    ) : journey.userRequestStatus === "REJECTED" ? (
                                        <Button disabled className="w-full bg-red-50 text-red-600 border border-red-200 font-semibold text-xs py-2 cursor-not-allowed">
                                            ✕ Request Declined
                                        </Button>
                                    ) : (
                                        <Button
                                            onClick={() => {
                                                setSelectedJourneyForJoin(journey);
                                                setJoinMessage("");
                                                setJoinError(null);
                                            }}
                                            className="w-full bg-primary hover:opacity-90 text-primary-foreground font-bold text-xs py-2 shadow-sm"
                                        >
                                            Request to Join
                                        </Button>
                                    )}
                                </div>
                            </Card>
                        );
                    })}
                </div>
            )}

            {/* Post a Journey Modal */}
            {isPostModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
                    <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-xl space-y-5 animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between border-b border-border/60 pb-3">
                            <h2 className="text-xl font-bold text-foreground">Post a New Journey</h2>
                            <button
                                onClick={() => setIsPostModalOpen(false)}
                                className="text-muted-foreground hover:text-foreground font-bold text-lg"
                            >
                                ✕
                            </button>
                        </div>
                        <form onSubmit={handleCreateJourney} className="space-y-4">
                            <div>
                                <Input
                                    label="Origin (e.g. Hostel Block A, Campus Gate 1)"
                                    placeholder="Enter your starting point on campus"
                                    value={postOrigin}
                                    onChange={(e) => setPostOrigin(e.target.value)}
                                    error={postFormErrors.origin?.[0]}
                                />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <Input
                                    label="Transit Point (Station/Airport)"
                                    placeholder="e.g. Central Railway Station"
                                    value={postTransitPoint}
                                    onChange={(e) => setPostTransitPoint(e.target.value)}
                                    error={postFormErrors.transitPoint?.[0]}
                                />
                                <Input
                                    label="Final Destination"
                                    placeholder="e.g. City Center / Hometown"
                                    value={postDestination}
                                    onChange={(e) => setPostDestination(e.target.value)}
                                    error={postFormErrors.destination?.[0]}
                                />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <Input
                                    label="Train / Flight # (Optional)"
                                    placeholder="e.g. Train #12627"
                                    value={postTrainNumber}
                                    onChange={(e) => setPostTrainNumber(e.target.value)}
                                    error={postFormErrors.trainNumber?.[0]}
                                />
                                <Input
                                    label="Available Seats to Split Cost"
                                    type="number"
                                    min="1"
                                    max="10"
                                    value={postSeats}
                                    onChange={(e) => setPostSeats(Number(e.target.value))}
                                    error={postFormErrors.availableSeats?.[0]}
                                />
                            </div>
                            <div>
                                <Input
                                    label="Departure Window (Date & Time)"
                                    type="datetime-local"
                                    value={postDepartureWindow}
                                    onChange={(e) => setPostDepartureWindow(e.target.value)}
                                    error={postFormErrors.departureWindow?.[0]}
                                />
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-border/60">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={() => setIsPostModalOpen(false)}
                                    disabled={isSubmittingPost}
                                >
                                    Cancel
                                </Button>
                                <Button type="submit" disabled={isSubmittingPost} className="font-semibold px-6">
                                    {isSubmittingPost ? "Posting..." : "Create Posting"}
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Request to Join Modal */}
            {selectedJourneyForJoin && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl space-y-4 animate-in fade-in zoom-in-95 duration-200">
                        <div className="flex items-center justify-between border-b border-border/60 pb-3">
                            <h2 className="text-lg font-bold text-foreground">Request to Join Journey</h2>
                            <button
                                onClick={() => setSelectedJourneyForJoin(null)}
                                className="text-muted-foreground hover:text-foreground font-bold text-lg"
                            >
                                ✕
                            </button>
                        </div>
                        <div className="text-xs text-muted-foreground space-y-1 bg-muted/30 p-3 rounded-lg border border-border/50">
                            <div><strong className="text-foreground">Route:</strong> {selectedJourneyForJoin.transitPoint} ➔ {selectedJourneyForJoin.destination}</div>
                            <div><strong className="text-foreground">Host:</strong> {selectedJourneyForJoin.creator.name} ({selectedJourneyForJoin.creator.gender || "Student"})</div>
                            <div><strong className="text-foreground">Departure:</strong> {new Date(selectedJourneyForJoin.departureWindow).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</div>
                        </div>
                        <form onSubmit={handleRequestJoin} className="space-y-4">
                            <div className="space-y-1">
                                <label className="text-xs font-semibold text-foreground">
                                    Optional Note to Host (max 300 chars)
                                </label>
                                <textarea
                                    className="w-full rounded-md border border-border bg-background p-3 text-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary min-h-[80px]"
                                    placeholder="e.g. Hi! I have one small suitcase and will be leaving straight from Hostel Block A around 4 PM."
                                    value={joinMessage}
                                    onChange={(e) => setJoinMessage(e.target.value)}
                                    maxLength={300}
                                />
                                {joinError && <p className="text-xs text-red-500 font-medium">{joinError}</p>}
                            </div>
                            <div className="flex items-center justify-end gap-3 pt-2">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setSelectedJourneyForJoin(null)}
                                    disabled={isSubmittingJoin}
                                >
                                    Cancel
                                </Button>
                                <Button type="submit" size="sm" disabled={isSubmittingJoin} className="font-bold px-5">
                                    {isSubmittingJoin ? "Submitting..." : "Send Join Request"}
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Contact Companion Modal (Unlocked when Accepted or Creator) */}
            {selectedCompanion && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className="w-full max-w-lg rounded-2xl border border-emerald-500/40 bg-card p-6 shadow-xl space-y-4 animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
                        <div className="flex items-center justify-between border-b border-border/60 pb-3 flex-shrink-0">
                            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold">
                                <span>💬</span>
                                <h2 className="text-lg text-foreground">Companion Details & Live Chat</h2>
                            </div>
                            <button
                                onClick={() => setSelectedCompanion(null)}
                                className="text-muted-foreground hover:text-foreground font-bold text-lg"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="space-y-4 overflow-y-auto flex-1 pr-1">
                            {/* Unlocked Info Banner */}
                            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-3.5 text-xs space-y-2">
                                <div className="text-emerald-800 dark:text-emerald-300 font-semibold">
                                    {selectedCompanion.creatorId === currentUser?.id ? (
                                        "You are the journey creator. Coordinate real-time with your accepted peer(s) below."
                                    ) : (
                                        "Your request has been mutually approved. You can now contact your peer directly!"
                                    )}
                                </div>
                                <div className="grid grid-cols-2 gap-2 text-[11px] rounded-lg bg-background/80 p-2.5 border border-emerald-500/10">
                                    <div>
                                        <span className="text-muted-foreground">Creator: </span>
                                        <span className="font-bold text-foreground">{selectedCompanion.creator.name}</span>
                                    </div>
                                    <div>
                                        <span className="text-muted-foreground">Contact: </span>
                                        <a href={`mailto:${selectedCompanion.creator.email}`} className="font-mono text-primary font-bold hover:underline">
                                            {selectedCompanion.creator.email || "Masked"}
                                        </a>
                                    </div>
                                    <div>
                                        <span className="text-muted-foreground">Campus: </span>
                                        <span className="font-medium">{selectedCompanion.creator.university || "Verified Campus"}</span>
                                    </div>
                                    <div>
                                        <span className="text-muted-foreground">Route: </span>
                                        <span className="font-medium">{selectedCompanion.transitPoint} → {selectedCompanion.destination}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Live Chat Room Container */}
                            <div className="flex flex-col h-[340px] rounded-xl border border-border bg-background shadow-inner">
                                <div className="flex items-center justify-between border-b border-border/60 bg-muted/30 px-4 py-2 text-xs font-bold text-foreground flex-shrink-0">
                                    <div className="flex items-center gap-2">
                                        <span className="relative flex h-2 w-2">
                                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                                        </span>
                                        <span>Live Campus Chat Room</span>
                                    </div>
                                    <span className="text-[10px] text-muted-foreground font-normal">Real-time synced (3s polling)</span>
                                </div>

                                {/* Messages Scroll Area */}
                                <div ref={chatScrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
                                    {messages.length === 0 ? (
                                        <div className="flex h-full flex-col items-center justify-center text-center text-muted-foreground text-xs p-4">
                                            <span className="text-2xl mb-1">👋</span>
                                            <p className="font-semibold text-foreground">No messages yet!</p>
                                            <p className="text-[11px]">Say hello and coordinate meeting spots, cab fares, or timings.</p>
                                        </div>
                                    ) : (
                                        messages.map((m) => {
                                            const isMe = m.senderId === currentUser?.id;
                                            return (
                                                <div key={m.id} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                                                    <span className="text-[10px] text-muted-foreground font-semibold px-1 mb-0.5">
                                                        {isMe ? "You" : m.sender.name || "Companion"}
                                                    </span>
                                                    <div
                                                        className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed shadow-sm break-words ${
                                                            isMe
                                                                ? "bg-primary text-primary-foreground rounded-br-xs"
                                                                : "bg-muted text-foreground rounded-bl-xs border border-border/50"
                                                        }`}
                                                    >
                                                        {m.content}
                                                    </div>
                                                    <span className="text-[9px] text-muted-foreground/80 px-1 mt-0.5">
                                                        {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                    </span>
                                                </div>
                                            );
                                        })
                                    )}
                                </div>

                                {/* Message Input Bar */}
                                <form onSubmit={handleSendMessage} className="flex items-center gap-2 border-t border-border/60 bg-muted/20 p-2.5 flex-shrink-0">
                                    <Input
                                        type="text"
                                        placeholder="Type your message to companion..."
                                        value={newMessage}
                                        onChange={(e) => setNewMessage(e.target.value)}
                                        disabled={isSendingMessage}
                                        className="flex-1 text-xs h-9 bg-background focus-visible:ring-1"
                                        maxLength={500}
                                    />
                                    <Button
                                        type="submit"
                                        size="sm"
                                        disabled={!newMessage.trim() || isSendingMessage}
                                        className="h-9 px-4 font-bold text-xs bg-primary hover:bg-primary/90 text-primary-foreground"
                                    >
                                        {isSendingMessage ? "..." : "Send"}
                                    </Button>
                                </form>
                            </div>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-border/50 flex-shrink-0">
                            {selectedCompanion.creator.email ? (
                                <a href={`mailto:${selectedCompanion.creator.email}?subject=CampusGo: Travel Companion Coordination (${selectedCompanion.transitPoint} to ${selectedCompanion.destination})`}>
                                    <Button variant="outline" size="sm" className="text-xs font-semibold">
                                        ✉️ Email Creator
                                    </Button>
                                </a>
                            ) : <div></div>}
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedCompanion(null)}
                                className="font-bold text-xs px-5"
                            >
                                Close
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
