"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function JoinTripButton({ tripId }: { tripId: string }) {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleJoin = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const res = await fetch(`/api/trips/${tripId}/join`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
            });

            if (res.ok || res.status === 201) {
                router.refresh();
            } else {
                const data = await res.json();
                setError(data.message || "Failed to join this trip");
            }
        } catch (err) {
            setError("Something went wrong while joining. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex flex-col gap-2 w-full">
            <Button
                onClick={handleJoin}
                disabled={isLoading}
                className="w-full h-11 text-base font-semibold shadow-md transition-all hover:scale-[1.01]"
            >
                {isLoading ? (
                    <span className="flex items-center justify-center gap-2">
                        <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Joining Journey...
                    </span>
                ) : (
                    "Join this Journey"
                )}
            </Button>
            {error && (
                <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-md p-2 text-center">
                    {error}
                </p>
            )}
        </div>
    );
}
