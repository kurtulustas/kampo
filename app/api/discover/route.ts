import { NextRequest, NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser, isAdminEmail, serializePublicUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const currentUser = await getSessionUser(req);
    const { searchParams } = new URL(req.url);
    const intent = searchParams.get("intent") || "ALL";

    const targetUniversity = currentUser?.university || "ADU";

    const alreadySwipedIds = currentUser
      ? (
          await prisma.swipe.findMany({
            where: { fromUserId: currentUser.id },
            select: { toUserId: true },
          })
        ).map((s) => s.toUserId)
      : [];

    // KURAL: role === "ADMIN" olan hesaplar Keşfet önerilerinde diğer kullanıcılara ASLA gösterilmez.
    const candidates = await prisma.user.findMany({
      where: {
        university: targetUniversity,
        isOnboarded: true,
        isBanned: false,
        role: { not: "ADMIN" },
        ...(currentUser ? { id: { notIn: [currentUser.id, ...alreadySwipedIds] } } : {}),
        ...(intent !== "ALL" ? { intentMode: intent } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 60,
    });

    const myDept = currentUser?.department?.toLowerCase().trim() || "";
    const shouldHideSameDept = currentUser?.hideSameDepartment ?? true;

    const filtered = candidates.filter((person) => {
      // Ek güvenlik katmanı: Admin e-postası veya ADMIN rolü hiçbir koşulda önerilmez
      if (person.role === "ADMIN" || isAdminEmail(person.email)) {
        return false;
      }

      if (myDept && person.department) {
        const otherDept = person.department.toLowerCase().trim();
        const sameDept = otherDept.includes(myDept) || myDept.includes(otherDept);
        if (sameDept && (shouldHideSameDept || person.hideSameDepartment)) {
          return false;
        }
      }
      return true;
    });

    // Spotlight Boost aktif olanlar ve VIP üyeler en üstte çıkar
    const now = Date.now();
    filtered.sort((a, b) => {
      const aBoost = a.boostedUntil && new Date(a.boostedUntil).getTime() > now ? 1 : 0;
      const bBoost = b.boostedUntil && new Date(b.boostedUntil).getTime() > now ? 1 : 0;
      if (aBoost !== bBoost) return bBoost - aBoost;
      const aVip = a.isPremium ? 1 : 0;
      const bVip = b.isPremium ? 1 : 0;
      return bVip - aVip;
    });

    const myInterests = new Set(currentUser?.interests || []);
    const enriched = filtered.map((person) => serializePublicUser(person, myInterests));

    return NextResponse.json({ candidates: enriched });
  } catch (err) {
    unstable_rethrow(err);
    console.error("[discover GET error]", err);
    return NextResponse.json({ error: "Adaylar getirilemedi." }, { status: 500 });
  }
}
