"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

interface DeleteTripButtonProps {
    tripId: string;
}

export function DeleteTripButton({ tripId }: DeleteTripButtonProps) {
    const [isDeleting, setIsDeleting] = useState(false);
    const router = useRouter();

    const handleDelete = async () => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this journey? This action cannot be undone and will delete the associated group chat."
        );

        if (!confirmed) return;

        setIsDeleting(true);
        try {
            const res = await fetch(`/api/trips/${tripId}`, {
                method: "DELETE",
            });

            if (res.ok) {
                router.refresh();
            } else {
                const data = await res.json().catch(() => null);
                alert(data?.message || "Failed to delete trip. Please try again.");
            }
        } catch (error) {
            console.error("Delete Trip Error:", error);
            alert("An unexpected error occurred while deleting the trip.");
        } finally {
            setIsDeleting(false);
        }
    };

    return (
        <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleDelete}
            disabled={isDeleting}
            className="h-8 text-xs font-semibold px-2.5 rounded-lg border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-500/10 hover:border-red-500/60 hover:text-red-700 dark:hover:text-red-300 transition-all flex items-center gap-1.5"
            title="Delete this trip and its group chat"
        >
            {isDeleting ? (
                <>
                    <svg className="animate-spin h-3.5 w-3.5 text-current" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Deleting...</span>
                </>
            ) : (
                <>
                    <svg className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    <span>Delete</span>
                </>
            )}
        </Button>
    );
}
