import { NextRequest, NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const currentUser = await getSessionUser(req);
    if (!currentUser) {
      return NextResponse.json({ error: "Oturum gerekli." }, { status: 401 });
    }

    const matchId = req.nextUrl.searchParams.get("matchId") || "";
    if (!matchId) {
      return NextResponse.json({ error: "matchId gerekli." }, { status: 400 });
    }

    const match = await prisma.match.findUnique({ where: { id: matchId } });
    if (!match || (match.userAId !== currentUser.id && match.userBId !== currentUser.id)) {
      return NextResponse.json({ error: "Bu sohbete erişim yetkin yok." }, { status: 403 });
    }

    const [messages] = await Promise.all([
      prisma.message.findMany({
        where: { matchId },
        orderBy: { createdAt: "asc" },
        take: 120,
      }),
      prisma.matchReadState
        .upsert({
          where: {
            matchId_userId: { matchId, userId: currentUser.id },
          },
          update: { lastReadAt: new Date() },
          create: { matchId, userId: currentUser.id, lastReadAt: new Date() },
        })
        .catch(() => null),
    ]);

    return NextResponse.json({ messages });
  } catch (err) {
    unstable_rethrow(err);
    console.error("[messages GET error]", err);
    return NextResponse.json({ error: "Mesajlar getirilemedi." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const currentUser = await getSessionUser(req);
    if (!currentUser) {
      return NextResponse.json({ error: "Oturum gerekli." }, { status: 401 });
    }

    const body = await req.json();
    const matchId = typeof body?.matchId === "string" ? body.matchId.trim() : "";
    const content = typeof body?.content === "string" ? body.content.trim() : "";

    if (!matchId || content.length === 0 || content.length > 600) {
      return NextResponse.json({ error: "Geçersiz mesaj içeriği." }, { status: 400 });
    }

    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: { userA: true, userB: true },
    });

    if (!match || (match.userAId !== currentUser.id && match.userBId !== currentUser.id)) {
      return NextResponse.json({ error: "Bu sohbete mesaj gönderemezsin." }, { status: 403 });
    }

    const otherUser = match.userAId === currentUser.id ? match.userB : match.userA;
    if (otherUser.isBanned) {
      return NextResponse.json({ error: "Bu kullanıcı artık aktif değil." }, { status: 403 });
    }

    const now = new Date();
    const [message] = await Promise.all([
      prisma.message.create({
        data: {
          matchId,
          senderId: currentUser.id,
          content,
        },
      }),
      prisma.matchReadState
        .upsert({
          where: { matchId_userId: { matchId, userId: currentUser.id } },
          update: { lastReadAt: now },
          create: { matchId, userId: currentUser.id, lastReadAt: now },
        })
        .catch(() => null),
      prisma.userStreak
        .upsert({
          where: { userId: currentUser.id },
          update: { lastActiveAt: now },
          create: { userId: currentUser.id, streak: 0, lastActiveAt: now },
        })
        .catch(() => null),
    ]);

    return NextResponse.json({ ok: true, message });
  } catch (err) {
    console.error("[messages POST error]", err);
    return NextResponse.json({ error: "Mesaj gönderilemedi." }, { status: 500 });
  }
}
