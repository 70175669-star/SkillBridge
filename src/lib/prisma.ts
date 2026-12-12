import path from "node:path";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const fallbackDbPath = path
  .resolve(process.cwd(), "prisma", "dev.db")
  .replace(/\\/g, "/");

const databaseUrl = process.env.DATABASE_URL?.trim() || `file:${fallbackDbPath}`;

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasourceUrl: databaseUrl,
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
