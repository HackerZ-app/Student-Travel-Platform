import Link from "next/link";
import { Button } from "@/components/ui/button";
import { auth, signOut } from "@/auth";
import { UserAvatar } from "@/components/ui/user-avatar";

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const session = await auth();

    return (
        <div className="flex min-h-screen flex-col bg-background text-foreground">
            <header className="sticky top-0 z-40 w-full border-b border-[var(--border)] backdrop-blur-md bg-background/80 transition-all">
                <div className="container flex h-16 items-center justify-between">
                    <div className="flex gap-8 items-center">
                        <Link href="/dashboard" className="flex items-center gap-2">
                            <span className="font-extrabold tracking-tight text-primary text-xl">CampusGo</span>
                        </Link>
                        <nav className="flex gap-6 hidden sm:flex">
                            <Link href="/dashboard" className="text-sm font-semibold text-muted hover:text-primary transition-colors">
                                Dashboard
                            </Link>
                            <Link href="/journeys" className="text-sm font-semibold text-muted hover:text-primary transition-colors">
                                Explore Feed
                            </Link>
                            <Link href="/post-trip" className="text-sm font-semibold text-muted hover:text-primary transition-colors">
                                Create Journey
                            </Link>
                            <Link href="/my-journeys" className="text-sm font-semibold text-muted hover:text-primary transition-colors">
                                My Journeys
                            </Link>
                            <Link href="/messages" className="text-sm font-semibold text-muted hover:text-primary transition-colors">
                                Message Hub
                            </Link>
                        </nav>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-3">
                            {session?.user && (
                                <UserAvatar
                                    name={session.user.name}
                                    image={session.user.image}
                                    university={session.user.email?.split("@")[1]}
                                    size="sm"
                                    profileId={session.user.id}
                                    showDetails={true}
                                />
                            )}
                            <form action={async () => {
                                "use server";
                                await signOut();
                            }}>
                                <Button variant="ghost" size="sm" className="font-semibold text-xs rounded-xl hover:bg-surface/80">
                                    Sign Out
                                </Button>
                            </form>
                        </div>
                    </div>
                </div>
            </header>
            <main className="flex-1 container py-6">{children}</main>
        </div>
    );
}
