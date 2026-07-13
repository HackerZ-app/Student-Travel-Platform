"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function ChatInput({ groupId }: { groupId: string }) {
    const [content, setContent] = useState("");
    const [isSending, setIsSending] = useState(false);
    const router = useRouter();

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!content.trim() || isSending) return;

        setIsSending(true);
        try {
            const res = await fetch("/api/messages", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    groupId,
                    content: content.trim(),
                }),
            });

            if (res.ok) {
                setContent("");
                router.refresh();
            }
        } catch (error) {
            console.error("Failed to send message:", error);
        } finally {
            setIsSending(false);
        }
    };

    return (
        <form onSubmit={handleSend} className="flex items-center gap-2 w-full">
            <Input
                type="text"
                placeholder="Type your message here... (e.g. 'Meet at Campus Gate 1 at 4 PM')"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                disabled={isSending}
                className="flex-1 bg-surface border-[var(--border)] h-11 text-sm rounded-xl focus-visible:ring-2 focus-visible:ring-primary"
            />
            <Button
                type="submit"
                disabled={!content.trim() || isSending}
                className="h-11 px-6 font-semibold rounded-xl shadow-sm transition-all hover:scale-[1.02]"
            >
                {isSending ? "Sending..." : "Send 🚀"}
            </Button>
        </form>
    );
}
