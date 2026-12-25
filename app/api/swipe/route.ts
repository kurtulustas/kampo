import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, serializePublicUser } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const currentUser = await getSessionUser(req);
    if (!currentUser) {
      return NextResponse.json({ error: "Kaydırmak için giriş yapmalısın." }, { status: 401 });
    }

    const body = await req.json();
    const toUserId = typeof body?.toUserId === "string" ? body.toUserId.trim() : "";
    const direction =
      body?.direction === "LEFT" || body?.direction === "RIGHT" || body?.direction === "SUPER"
        ? body.direction
        : "LEFT";

    if (!toUserId || toUserId === currentUser.id) {
      return NextResponse.json({ error: "Geçersiz hedef kullanıcı." }, { status: 400 });
    }

    const targetUser = await prisma.user.findUnique({ where: { id: toUserId } });
    if (!targetUser || targetUser.isBanned) {
      return NextResponse.json({ error: "Kullanıcı bulunamadı." }, { status: 404 });
    }

    await prisma.swipe.upsert({
      where: {
        fromUserId_toUserId: { fromUserId: currentUser.id, toUserId },
      },
      update: { direction },
      create: { fromUserId: currentUser.id, toUserId, direction },
    });

    let matched = false;
    let matchId: string | null = null;

    if (direction === "RIGHT" || direction === "SUPER") {
      const reverseSwipe = await prisma.swipe.findUnique({
        where: {
          fromUserId_toUserId: { fromUserId: toUserId, toUserId: currentUser.id },
        },
      });

      if (reverseSwipe && (reverseSwipe.direction === "RIGHT" || reverseSwipe.direction === "SUPER")) {
        const [userAId, userBId] = [currentUser.id, toUserId].sort();
        const existingMatch = await prisma.match.findUnique({
          where: { userAId_userBId: { userAId, userBId } },
        });

        if (existingMatch) {
          matched = true;
          matchId = existingMatch.id;
        } else {
          const createdMatch = await prisma.match.create({
            data: { userAId, userBId },
          });
          matched = true;
          matchId = createdMatch.id;
        }
      }
    }

    return NextResponse.json({
      ok: true,
      matched,
      matchId,
      matchedUser: matched
        ? serializePublicUser(targetUser, new Set(currentUser.interests))
        : null,
    });
  } catch (err) {
    console.error("[swipe POST error]", err);
    return NextResponse.json({ error: "Kaydırma kaydedilemedi." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const currentUser = await getSessionUser(req);
    if (!currentUser) {
      return NextResponse.json({ error: "Oturum gerekli." }, { status: 401 });
    }

    const toUserId = req.nextUrl.searchParams.get("toUserId") || "";
    if (!toUserId) {
      return NextResponse.json({ error: "toUserId eksik." }, { status: 400 });
    }

    await prisma.swipe
      .delete({
        where: {
          fromUserId_toUserId: { fromUserId: currentUser.id, toUserId },
        },
      })
      .catch(() => null);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[swipe DELETE error]", err);
    return NextResponse.json({ error: "Geri alma işlemi başarısız." }, { status: 500 });
  }
}
