import { PrismaClient } from "@prisma/client";

declare global {
  var __kampoPrisma: PrismaClient | undefined;
}

export const prisma =
  globalThis.__kampoPrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalThis.__kampoPrisma = prisma;
}
