import { z } from "zod";

export const createJourneySchema = z.object({
    origin: z.string().min(2, { message: "Origin is required" }),
    transitPoint: z.string().min(2, { message: "Transit point is required" }),
    destination: z.string().min(2, { message: "Destination is required" }),
    trainNumber: z.string().optional(),
    departureWindow: z.string().refine((val) => !isNaN(Date.parse(val)), {
        message: "Invalid ISO datetime string",
    }),
    availableSeats: z.number().int().min(1, { message: "Available seats must be at least 1" }).max(10, { message: "Available seats cannot exceed 10" }),
});

export const createRequestSchema = z.object({
    message: z.string().max(300, { message: "Message cannot exceed 300 characters" }).optional(),
});

export type CreateJourneyInput = z.infer<typeof createJourneySchema>;
export type CreateRequestInput = z.infer<typeof createRequestSchema>;
