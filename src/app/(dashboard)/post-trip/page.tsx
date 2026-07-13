"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardContent } from "@/components/ui/card";

export default function PostTripPage() {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);

        const formData = new FormData(e.currentTarget);
        const origin = formData.get("origin") as string;
        const destination = formData.get("destination") as string;
        const date = formData.get("date") as string;
        const time = formData.get("time") as string;
        const transportMode = formData.get("transportMode") as string;
        const notes = formData.get("notes") as string;

        const data = {
            origin,
            destination,
            date,
            time,
            transportMode,
            mode: transportMode,
            notes,
            description: notes,
        };

        try {
            const res = await fetch("/api/trips", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data),
            });

            if (res.ok) {
                router.push("/dashboard");
                router.refresh();
            } else {
                const responseData = await res.json();
                setError(responseData.message || "Failed to create trip");
            }
        } catch (_err) {
            setError("Something went wrong while posting the trip. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex justify-center py-6">
            <Card className="w-full max-w-xl shadow-sm hover:shadow-md hover:border-primary/50 transition-all duration-200 border border-[var(--border)] bg-card rounded-2xl overflow-hidden">
                <CardHeader className="p-6 pb-4 border-b border-[var(--border)]/60 bg-surface/50">
                    <h1 className="text-2xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
                        <span>🗺️</span> Post a Trip
                    </h1>
                    <p className="text-sm text-muted">Share your journey details and find travel buddies across campus.</p>
                </CardHeader>
                <CardContent className="p-6">
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Input
                                id="origin"
                                name="origin"
                                label="From"
                                placeholder="Campus / Hostel"
                                required
                                disabled={isLoading}
                            />
                            <Input
                                id="destination"
                                name="destination"
                                label="To"
                                placeholder="Airport / Railway Station"
                                required
                                disabled={isLoading}
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Input
                                id="date"
                                name="date"
                                type="date"
                                label="Date"
                                required
                                disabled={isLoading}
                            />
                            <Input
                                id="time"
                                name="time"
                                type="time"
                                label="Time (Approx)"
                                disabled={isLoading}
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label htmlFor="transportMode" className="text-sm font-semibold text-foreground">
                                Transport Mode
                            </label>
                            <select
                                id="transportMode"
                                name="transportMode"
                                className="flex h-11 w-full rounded-xl border border-[var(--border)] bg-surface px-3.5 py-2 text-sm focus-visible:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
                                required
                                disabled={isLoading}
                            >
                                <option value="">Select Transport Mode...</option>
                                <option value="Cab">Cab / Taxi</option>
                                <option value="Train">Train</option>
                                <option value="Bus">Bus</option>
                                <option value="Flight">Flight</option>
                            </select>
                        </div>

                        <Input
                            id="notes"
                            name="notes"
                            label="Notes (Optional)"
                            placeholder="e.g. Looking for 2 people to split a cab to the airport."
                            disabled={isLoading}
                        />

                        {error && (
                            <div className="p-3.5 text-sm text-red-600 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl font-medium">
                                {error}
                            </div>
                        )}

                        <div className="flex justify-end gap-3 pt-3 border-t border-[var(--border)]/60">
                            <Button
                                type="button"
                                variant="ghost"
                                onClick={() => router.back()}
                                disabled={isLoading}
                                className="rounded-xl font-semibold px-5"
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isLoading} className="rounded-xl font-semibold px-6 shadow-sm">
                                {isLoading ? (
                                    <span className="flex items-center gap-2">
                                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Posting...
                                    </span>
                                ) : (
                                    "Post Trip 🚀"
                                )}
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
