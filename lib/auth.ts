import { NextRequest, NextResponse } from "next/server";
import { SignJWT, jwtVerify } from "jose";
import type { User } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { isIntentMode, type PublicCampusUser } from "@/lib/types";

export const SESSION_COOKIE_NAME = "kampo_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 gün

const DEFAULT_ADMIN_EMAILS = ["251001320@stu.adu.edu.tr"];

export function isAdminEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  const envAdmins = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return DEFAULT_ADMIN_EMAILS.includes(normalized) || envAdmins.includes(normalized);
}

export function extractUniversityFromEduTr(email: string): string | null {
  const normalized = email.trim().toLowerCase();
  if (!normalized.endsWith(".edu.tr")) return null;

  const domainPart = normalized.split("@")[1];
  if (!domainPart) return null;

  const withoutSuffix = domainPart.replace(/\.edu\.tr$/, "");
  const segments = withoutSuffix.split(".").filter(Boolean);
  const code = segments[segments.length - 1];
  return code ? code.toUpperCase() : null;
}

let warnedMissingSecret = false;

export function getJwtSecretKey(): Uint8Array {
  const raw =
    process.env.JWT_SECRET?.trim() ||
    process.env.AUTH_SECRET?.trim() ||
    "";

  if (!raw) {
    if (process.env.NODE_ENV === "production" && !warnedMissingSecret) {
      warnedMissingSecret = true;
      console.warn(
        "[Kampo Auth] UYARI: JWT_SECRET ortam değişkeni tanımlı değil! Üretim ortamında mutlaka güçlü bir JWT_SECRET tanımlayın."
      );
    }
    return new TextEncoder().encode("kampo-dev-fallback-secret-key-change-in-prod");
  }

  return new TextEncoder().encode(raw);
}

export interface SessionJwtPayload {
  userId: string;
  email: string;
  university: string;
  role: string;
}

export async function signSessionToken(payload: SessionJwtPayload): Promise<string> {
  return new SignJWT({
    userId: payload.userId,
    email: payload.email,
    university: payload.university,
    role: payload.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(getJwtSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionJwtPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretKey());
    if (typeof payload.userId !== "string" || !payload.userId) {
      return null;
    }
    return {
      userId: payload.userId,
      email: typeof payload.email === "string" ? payload.email : "",
      university: typeof payload.university === "string" ? payload.university : "ADU",
      role: typeof payload.role === "string" ? payload.role : "USER",
    };
  } catch {
    return null;
  }
}

export function setSessionCookie(res: NextResponse, token: string): void {
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getSessionUserId(req: NextRequest): Promise<string | null> {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const verified = await verifySessionToken(token);
  return verified?.userId ?? null;
}

export async function getSessionUser(req: NextRequest): Promise<User | null> {
  const userId = await getSessionUserId(req);
  if (!userId) return null;

  let user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.isBanned) {
    return null;
  }

  if (isAdminEmail(user.email) && user.role !== "ADMIN") {
    user = await prisma.user.update({
      where: { id: user.id },
      data: { role: "ADMIN" },
    });
  }

  return user;
}

export async function requireAdminUser(req: NextRequest): Promise<User | null> {
  const user = await getSessionUser(req);
  if (!user || user.role !== "ADMIN") return null;
  return user;
}

export function serializePublicUser(
  person: User,
  viewerInterests: Set<string> = new Set()
): PublicCampusUser {
  const common = person.interests.filter((tag) => viewerInterests.has(tag));
  const baseScore = 76 + (((person.name?.length || 5) * 3) % 18);
  const bonus = Math.min(common.length * 4, 12);
  const intentMode = isIntentMode(person.intentMode) ? person.intentMode : "DATING";

  return {
    id: person.id,
    name: person.name?.trim() || "Öğrenci",
    age: person.age || 20,
    university: person.university,
    faculty: person.faculty?.trim() || `${person.university} Kampüsü`,
    department: person.department?.trim() || "Bölüm belirtilmedi",
    bio: person.bio?.trim() || "Kampüste yeni insanlarla tanışmak için buradayım.",
    role: person.role,
    isPremium: person.isPremium,
    activeCrown: person.activeCrown,
    activeFrame: person.activeFrame,
    activeBadge: person.activeBadge,
    boostedUntil: person.boostedUntil ? person.boostedUntil.toISOString() : null,
    intentMode,
    interests: person.interests,
    photos: person.photos,
    promptQuestion: person.promptQuestion?.trim() || "Hafta sonu ideal planım",
    promptAnswer: person.promptAnswer?.trim() || "İyi bir kahve ve keyifli sohbet.",
    matchScore: Math.min(baseScore + bonus, 98),
    commonInterests: common.length > 0 ? common : person.interests.slice(0, 3),
  };
}
