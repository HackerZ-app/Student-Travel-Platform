"use client";

import React from "react";
import Link from "next/link";

interface UserAvatarProps {
    name?: string | null;
    image?: string | null;
    university?: string | null;
    size?: "sm" | "md" | "lg" | "xl";
    className?: string;
    showDetails?: boolean;
    profileId?: string;
}

export function UserAvatar({
    name,
    image,
    university,
    size = "md",
    className = "",
    showDetails = false,
    profileId,
}: UserAvatarProps) {
    const displayName = name || "Campus Peer";
    const initial = displayName.trim()[0]?.toUpperCase() || "U";

    const sizeClasses = {
        sm: "h-8 w-8 text-xs",
        md: "h-10 w-10 text-sm",
        lg: "h-14 w-14 text-lg",
        xl: "h-24 w-24 sm:h-28 sm:w-28 text-3xl font-extrabold",
    }[size];

    const domain = university
        ? university.includes("@")
            ? university.split("@")[1]
            : university
        : "campus.edu";

    const avatarContent = (
        <div
            className={`relative inline-flex items-center justify-center shrink-0 rounded-full bg-primary/10 text-primary font-semibold overflow-hidden border border-primary/20 ${sizeClasses} ${className}`}
            aria-label={displayName}
            title={displayName}
        >
            {image ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                    src={image}
                    alt={displayName}
                    className="h-full w-full object-cover"
                />
            ) : (
                <span>{initial}</span>
            )}
        </div>
    );

    if (!showDetails) {
        return profileId ? (
            <Link href={`/profile/${profileId}`} className="shrink-0 hover:opacity-80 transition-opacity">
                {avatarContent}
            </Link>
        ) : (
            avatarContent
        );
    }

    const detailsContent = (
        <div className="flex items-center gap-3 min-w-0">
            {avatarContent}
            <div className="flex flex-col min-w-0">
                <span className="font-bold text-foreground text-sm truncate tracking-tight">
                    {displayName}
                </span>
                <span className="text-xs text-muted truncate">
                    @{domain}
                </span>
            </div>
        </div>
    );

    if (profileId) {
        return (
            <Link
                href={`/profile/${profileId}`}
                className="flex items-center gap-3 min-w-0 hover:opacity-80 transition-opacity group/profile"
            >
                {avatarContent}
                <div className="flex flex-col min-w-0">
                    <span className="font-bold text-foreground text-sm truncate tracking-tight group-hover/profile:text-primary transition-colors">
                        {displayName}
                    </span>
                    <span className="text-xs text-muted truncate">
                        @{domain}
                    </span>
                </div>
            </Link>
        );
    }

    return detailsContent;
}
