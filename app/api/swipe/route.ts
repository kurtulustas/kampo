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

export async function POST(req: NextRequest) {
  try {
    const fromUserId = await getUserIdFromRequest(req);
    if (!fromUserId) {
      return NextResponse.json({ error: "Oturum gerekli." }, { status: 401 });
    }

    const body = await req.json();
    const toUserId = typeof body?.toUserId === "string" ? body.toUserId : "";
    const direction =
      body?.direction === "LEFT" || body?.direction === "RIGHT" || body?.direction === "SUPER"
        ? body.direction
        : "LEFT";

    if (!toUserId || toUserId === fromUserId) {
      return NextResponse.json({ error: "Geçersiz hedef kullanıcı." }, { status: 400 });
    }

    await prisma.swipe.upsert({
      where: {
        fromUserId_toUserId: { fromUserId, toUserId },
      },
      update: { direction },
      create: { fromUserId, toUserId, direction },
    });

    let matched = false;
    let matchId: string | null = null;

    if (direction === "RIGHT" || direction === "SUPER") {
      const reverseSwipe = await prisma.swipe.findUnique({
        where: {
          fromUserId_toUserId: { fromUserId: toUserId, toUserId: fromUserId },
        },
      });

      const targetUser = await prisma.user.findUnique({ where: { id: toUserId } });
      const isSeedProfile =
        targetUser?.email.endsWith("@stu.adu.edu.tr") &&
        [
          "defne.mimarlik@stu.adu.edu.tr",
          "zeynep.muh@stu.adu.edu.tr",
          "selin.iibf@stu.adu.edu.tr",
        ].includes(targetUser.email);

      if (
        (reverseSwipe && (reverseSwipe.direction === "RIGHT" || reverseSwipe.direction === "SUPER")) ||
        isSeedProfile
      ) {
        const [userAId, userBId] = [fromUserId, toUserId].sort();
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

    return NextResponse.json({ ok: true, matched, matchId });
  } catch (err) {
    console.error("[swipe POST error]", err);
    return NextResponse.json({ error: "Kaydırma kaydedilemedi." }, { status: 500 });
  }
}
