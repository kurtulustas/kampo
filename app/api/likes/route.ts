import { NextRequest, NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE_NAME, getSessionUser, serializePublicUser } from "@/lib/auth";
import { isIntentMode, type LikedByItem } from "@/lib/types";

export async function GET(req: NextRequest) {
  try {
    const currentUser = await getSessionUser(req);
    if (!currentUser) {
      const hasCookie = Boolean(req.cookies.get(SESSION_COOKIE_NAME)?.value);
      return NextResponse.json(
        { count: 0, unlocked: false, items: [] },
        { status: hasCookie ? 401 : 200 }
      );
    }

    const [mySwipes, myMatches] = await Promise.all([
      prisma.swipe.findMany({
        where: { fromUserId: currentUser.id },
        select: { toUserId: true },
      }),
      prisma.match.findMany({
        where: {
          OR: [{ userAId: currentUser.id }, { userBId: currentUser.id }],
        },
        select: { userAId: true, userBId: true },
      }),
    ]);

    const excludedIds = new Set<string>([currentUser.id]);
    for (const s of mySwipes) excludedIds.add(s.toUserId);
    for (const m of myMatches) {
      excludedIds.add(m.userAId);
      excludedIds.add(m.userBId);
    }

    const incomingSwipes = await prisma.swipe.findMany({
      where: {
        toUserId: currentUser.id,
        direction: { in: ["RIGHT", "SUPER"] },
        fromUserId: { notIn: Array.from(excludedIds) },
        fromUser: {
          isBanned: false,
          isOnboarded: true,
        },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
      include: {
        fromUser: true,
      },
    });

    const unlocked = Boolean(currentUser.isPremium || currentUser.role === "ADMIN");
    const myInterests = new Set(currentUser.interests || []);

    const items: LikedByItem[] = incomingSwipes.map((sw) => {
      const person = sw.fromUser;
      const isSuper = sw.direction === "SUPER";
      const createdAt = sw.createdAt.toISOString();

      if (unlocked) {
        return {
          swipeId: sw.id,
          isSuper,
          createdAt,
          locked: false,
          user: serializePublicUser(person, myInterests),
        };
      }

      return {
        swipeId: sw.id,
        isSuper,
        createdAt,
        locked: true,
        teaser: {
          initial: (person.name?.trim()?.[0] || "K").toUpperCase(),
          faculty: person.faculty?.trim() || `${person.university} Kampüsü`,
          intentMode: isIntentMode(person.intentMode) ? person.intentMode : "DATING",
          age: person.age || 20,
          activeCrown: person.activeCrown,
          activeFrame: person.activeFrame,
        },
      };
    });

    return NextResponse.json({
      count: items.length,
      unlocked,
      items,
    });
  } catch (err) {
    unstable_rethrow(err);
    console.error("[likes GET error]", err);
    return NextResponse.json({ error: "Beğeniler alınamadı." }, { status: 500 });
  }
}
