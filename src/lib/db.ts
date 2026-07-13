import { PrismaClient } from "@prisma/client";

declare global {
    var prisma: PrismaClient | undefined;
}

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
    console.error("ERROR: DATABASE_URL environment variable is missing or empty at runtime.");
}

const createPrismaClient = () => {
    const url = process.env.DATABASE_URL;
    if (!url) {
        console.error("ERROR: Cannot initialize PrismaClient without a valid DATABASE_URL in process.env.");
    }
    return new PrismaClient({
        datasources: {
            db: {
                url: url || process.env.DATABASE_URL,
            },
        },
    });
};

export const db = globalThis.prisma || createPrismaClient();

if (process.env.NODE_ENV !== "production") {
    globalThis.prisma = db;
}
