"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { UserAvatar } from "@/components/ui/user-avatar";

interface TripItem {
    id: string;
    origin: string;
    destination: string;
    date: string;
    time: string | null;
    mode: string;
    transportMode: string | null;
    description: string | null;
    notes: string | null;
    userId: string;
    user: {
        id: string;
        name: string | null;
        email: string | null;
        image: string | null;
        university: string | null;
    };
}

interface ExploreFeedClientProps {
    trips: TripItem[];
    currentUser: {
        id: string;
        name: string;
        email: string;
    } | null;
}

const CATEGORIES = ["All", "Cab", "Train", "Flight", "Bus"];

export function ExploreFeedClient({ trips, currentUser: _currentUser }: ExploreFeedClientProps) {
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("All");

    const filteredTrips = useMemo(() => {
        return trips.filter((trip) => {
            const displayMode = (trip.transportMode || trip.mode || "").toLowerCase();
            const matchesCategory =
                selectedCategory === "All" || displayMode.includes(selectedCategory.toLowerCase());

            if (!matchesCategory) return false;

            if (!searchQuery.trim()) return true;

            const q = searchQuery.toLowerCase();
            const origin = trip.origin.toLowerCase();
            const destination = trip.destination.toLowerCase();
            const driverName = (trip.user.name || "").toLowerCase();
            const notes = (trip.notes || trip.description || "").toLowerCase();
            const domain = (trip.user.email ? trip.user.email.split("@")[1] : trip.user.university || "").toLowerCase();

            return (
                origin.includes(q) ||
                destination.includes(q) ||
                driverName.includes(q) ||
                notes.includes(q) ||
                domain.includes(q)
            );
        });
    }, [trips, searchQuery, selectedCategory]);

    return (
        <div className="flex flex-col gap-8">
            {/* Header & Post CTA */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border)] pb-6">
                <div>
                    <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Explore Feed</h1>
                    <p className="text-sm text-muted mt-1">
                        Discover and connect with verified campus peers sharing trips and splitting costs.
                    </p>
                </div>
                <Link href="/post-trip">
                    <Button className="w-full sm:w-auto shadow-sm font-semibold rounded-xl px-5">
                        Create Journey 🚀
                    </Button>
                </Link>
            </div>

            {/* Interactive Search Bar & Category Pills */}
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 bg-card p-4 rounded-2xl border border-[var(--border)] shadow-sm">
                <div className="relative flex-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted text-sm">
                        🔍
                    </span>
                    <Input
                        type="text"
                        placeholder="Search by destination, origin, driver name, or campus..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-9 bg-surface border-[var(--border)] h-11 w-full rounded-xl text-sm focus-visible:ring-2 focus-visible:ring-primary"
                    />
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
                    {CATEGORIES.map((category) => {
                        const isSelected = selectedCategory === category;
                        return (
                            <button
                                key={category}
                                type="button"
                                onClick={() => setSelectedCategory(category)}
                                className={`px-4.5 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap tracking-tight ${
                                    isSelected
                                        ? "bg-primary text-primary-foreground shadow-sm"
                                        : "bg-surface text-muted hover:text-foreground border border-[var(--border)]"
                                }`}
                            >
                                {category}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Trips Grid */}
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filteredTrips.length === 0 ? (
                    <div className="col-span-full flex flex-col items-center justify-center py-16 bg-card rounded-2xl border border-dashed border-[var(--border)] text-center">
                        <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center text-3xl mb-3">
                            🚗
                        </div>
                        <h3 className="text-lg font-extrabold tracking-tight text-foreground">No matching journeys found</h3>
                        <p className="text-xs text-muted max-w-sm mt-1 mb-6">
                            We couldn&apos;t find any active trips matching your filter or query. Be the first to post this route!
                        </p>
                        <Link href="/post-trip">
                            <Button size="sm" className="font-semibold rounded-xl">Post a New Trip</Button>
                        </Link>
                    </div>
                ) : (
                    filteredTrips.map((trip) => {
                        const driverName = trip.user.name || "Campus Student";
                        const collegeDomain = trip.user.email
                            ? trip.user.email.split("@")[1]
                            : trip.user.university || "campus.edu";
                        const displayMode = trip.transportMode || trip.mode || "Cab";
                        const notes = trip.notes || trip.description || "No specific notes provided for this trip.";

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
                                            ⏰ {new Date(trip.date).toLocaleDateString()}{" "}
                                            {trip.time ? `• ${trip.time}` : ""}
                                        </span>
                                    </div>

                                    <h3 className="text-lg font-extrabold tracking-tight text-foreground leading-snug">
                                        {trip.origin}{" "}
                                        <span className="text-primary mx-1">→</span>{" "}
                                        {trip.destination}
                                    </h3>
                                </CardHeader>

                                <CardContent className="p-5 pt-0 flex flex-col justify-between flex-1 gap-4">
                                    <p className="text-xs text-muted line-clamp-2 bg-surface p-3 rounded-xl border border-[var(--border)]/60">
                                        &ldquo;{notes}&rdquo;
                                    </p>

                                    <div className="flex items-center justify-between pt-3 border-t border-[var(--border)] gap-2 min-w-0">
                                        <div className="min-w-0 flex-1">
                                            <UserAvatar
                                                name={driverName}
                                                image={trip.user.image}
                                                university={collegeDomain}
                                                size="sm"
                                                profileId={trip.user.id}
                                                showDetails={true}
                                            />
                                        </div>

                                        <Link href={`/groups/${trip.id}`} className="shrink-0">
                                            <Button size="sm" variant="secondary" className="h-8 text-xs font-semibold px-3 rounded-lg group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                                                View Trip →
                                            </Button>
                                        </Link>
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })
                )}
            </div>
        </div>
    );
}
