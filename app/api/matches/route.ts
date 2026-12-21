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
    const userId = await getUserIdFromRequest(req);
    if (!userId) {
      return NextResponse.json({ matches: [] });
    }

    const currentUser = await prisma.user.findUnique({ where: { id: userId } });
    const myInterests = new Set(currentUser?.interests || []);

    const rawMatches = await prisma.match.findMany({
      where: {
        OR: [{ userAId: userId }, { userBId: userId }],
      },
      orderBy: { createdAt: "desc" },
      include: {
        userA: true,
        userB: true,
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    const matches = rawMatches.map((m) => {
      const other = m.userAId === userId ? m.userB : m.userA;
      const common = other.interests.filter((tag) => myInterests.has(tag));
      const baseScore = 76 + (((other.name?.length || 5) * 3) % 18);
      const bonus = Math.min(common.length * 4, 12);
      const lastMessage = m.messages[0] || null;

      return {
        matchId: m.id,
        createdAt: m.createdAt,
        lastMessage: lastMessage
          ? {
              id: lastMessage.id,
              content: lastMessage.content,
              senderId: lastMessage.senderId,
              createdAt: lastMessage.createdAt,
            }
          : null,
        otherUser: {
          id: other.id,
          name: other.name || "Öğrenci",
          age: other.age || 20,
          faculty: other.faculty || "Kampüs",
          department: other.department || "Bölüm belirtilmedi",
          university: other.university,
          intentMode: other.intentMode,
          bio: other.bio,
          promptQuestion: other.promptQuestion,
          promptAnswer: other.promptAnswer,
          matchScore: Math.min(baseScore + bonus, 98),
          commonInterests: common.length > 0 ? common : other.interests.slice(0, 3),
        },
      };
    });

    return NextResponse.json({ matches });
  } catch (err) {
    console.error("[matches GET error]", err);
    return NextResponse.json({ error: "Eşleşmeler alınamadı." }, { status: 500 });
  }
}
