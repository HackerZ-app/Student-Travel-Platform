import { Card } from "@/components/ui/card";

export default function MessagesDefaultPage() {
    return (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center h-full bg-surface/30">
            <Card className="max-w-md w-full p-8 shadow-sm border border-[var(--border)] bg-card rounded-2xl">
                <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center text-3xl mx-auto mb-4">
                    💬
                </div>
                <h2 className="text-xl font-bold text-foreground">Co-Traveler Chat Room</h2>
                <p className="text-xs text-muted mt-2 leading-relaxed">
                    Select a journey chat from the left sidebar to start coordinating pickup locations, timings, luggage details, and cost splits with your group.
                </p>
            </Card>
        </div>
    );
}
