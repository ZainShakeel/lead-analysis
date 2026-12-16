import { PrismaClient } from "@prisma/client";

// Standard Next.js pattern to avoid exhausting DB connections from hot
// reload in dev creating a new PrismaClient on every file change.
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
