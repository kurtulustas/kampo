import { NextRequest, NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE_NAME, getSessionUser, serializePublicUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const currentUser = await getSessionUser(req);
    if (!currentUser) {
      const hasCookie = Boolean(req.cookies.get(SESSION_COOKIE_NAME)?.value);
      return NextResponse.json(
        { matches: [], ...(hasCookie ? { error: "Oturum süresi doldu." } : {}) },
        { status: hasCookie ? 401 : 200 }
      );
    }

    const myInterests = new Set(currentUser.interests || []);

    const [rawMatches, readStates] = await Promise.all([
      prisma.match.findMany({
        where: {
          OR: [{ userAId: currentUser.id }, { userBId: currentUser.id }],
        },
        orderBy: { createdAt: "desc" },
        include: {
          userA: true,
          userB: true,
          messages: {
            orderBy: { createdAt: "desc" },
            take: 25,
          },
        },
      }),
      prisma.matchReadState
        .findMany({
          where: { userId: currentUser.id },
          select: { matchId: true, lastReadAt: true },
        })
        .catch(() => []),
    ]);

    const readMap = new Map<string, Date>();
    for (const rs of readStates) {
      readMap.set(rs.matchId, rs.lastReadAt);
    }

    const visibleSorted = rawMatches
      .filter((m) => {
        const other = m.userAId === currentUser.id ? m.userB : m.userA;
        return !other.isBanned;
      })
      .sort((a, b) => {
        const aTs = (a.messages[0]?.createdAt ?? a.createdAt).getTime();
        const bTs = (b.messages[0]?.createdAt ?? b.createdAt).getTime();
        return bTs - aTs;
      });

    const matches = visibleSorted.map((m) => {
      const other = m.userAId === currentUser.id ? m.userB : m.userA;
      const lastMessage = m.messages[0] || null;
      const lastReadAt = readMap.get(m.id);

      const unreadCount = m.messages.filter((msg) => {
        if (msg.senderId === currentUser.id) return false;
        if (!lastReadAt) return true;
        return msg.createdAt.getTime() > lastReadAt.getTime();
      }).length;

      return {
        matchId: m.id,
        createdAt: m.createdAt.toISOString(),
        unreadCount,
        lastMessage: lastMessage
          ? {
              id: lastMessage.id,
              content: lastMessage.content,
              senderId: lastMessage.senderId,
              createdAt: lastMessage.createdAt.toISOString(),
            }
          : null,
        otherUser: serializePublicUser(other, myInterests),
      };
    });

    return NextResponse.json({ matches });
  } catch (err) {
    unstable_rethrow(err);
    console.error("[matches GET error]", err);
    return NextResponse.json({ error: "Eşleşmeler alınamadı." }, { status: 500 });
  }
}
