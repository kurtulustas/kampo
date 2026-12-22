import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { prisma } from "@/lib/prisma";

function getSecretKey() {
  const secret = process.env.JWT_SECRET || "kampo-dev-fallback-secret-key-change-in-prod";
  return new TextEncoder().encode(secret);
}

async function getUserIdFromRequest(req: NextRequest): Promise<string | null> {
  const token = req.cookies.get("kampo_session")?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return typeof payload.userId === "string" ? payload.userId : null;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  try {
    const currentUserId = await getUserIdFromRequest(req);
    const { searchParams } = new URL(req.url);
    const intent = searchParams.get("intent") || "ALL";

    const currentUser = currentUserId
      ? await prisma.user.findUnique({ where: { id: currentUserId } })
      : null;

    const targetUniversity = currentUser?.university || "ADU";

    const alreadySwipedIds = currentUser
      ? (
          await prisma.swipe.findMany({
            where: { fromUserId: currentUser.id },
            select: { toUserId: true },
          })
        ).map((s) => s.toUserId)
      : [];

    const candidates = await prisma.user.findMany({
      where: {
        university: targetUniversity,
        isOnboarded: true,
        isBanned: false,
        ...(currentUser ? { id: { notIn: [currentUser.id, ...alreadySwipedIds] } } : {}),
        ...(intent !== "ALL" ? { intentMode: intent } : {}),
      },
      orderBy: { createdAt: "desc" },
    });

    const myDept = currentUser?.department?.toLowerCase().trim() || "";
    const shouldHideSameDept = currentUser?.hideSameDepartment ?? true;

    const filtered = candidates.filter((person) => {
      if (shouldHideSameDept && myDept && person.department) {
        if (person.department.toLowerCase().includes(myDept)) {
          return false;
        }
      }
      return true;
    });

    // Spotlight Boost aktif olanlar ve VIP'ler en üstte çıkar
    const now = Date.now();
    filtered.sort((a, b) => {
      const aBoost = a.boostedUntil && new Date(a.boostedUntil).getTime() > now ? 1 : 0;
      const bBoost = b.boostedUntil && new Date(b.boostedUntil).getTime() > now ? 1 : 0;
      if (aBoost !== bBoost) return bBoost - aBoost;
      const aVip = a.isPremium || a.role === "ADMIN" ? 1 : 0;
      const bVip = b.isPremium || b.role === "ADMIN" ? 1 : 0;
      return bVip - aVip;
    });

    const myInterests = new Set(currentUser?.interests || []);
    const enriched = filtered.map((person) => {
      const common = person.interests.filter((tag) => myInterests.has(tag));
      const baseScore = 76 + ((person.name?.length || 5) * 3) % 18;
      const bonus = Math.min(common.length * 4, 12);
      return {
        ...person,
        matchScore: Math.min(baseScore + bonus, 98),
        commonInterests: common.length > 0 ? common : person.interests.slice(0, 3),
      };
    });

    return NextResponse.json({ candidates: enriched });
  } catch (err) {
    console.error("[discover GET error]", err);
    return NextResponse.json({ error: "Adaylar getirilemedi." }, { status: 500 });
  }
}
