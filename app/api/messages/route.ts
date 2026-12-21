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

const SEED_REPLIES: Record<string, string> = {
  "defne.mimarlik@stu.adu.edu.tr":
    "Tesadüfe bak, tam da stüdyodan çıkıp kahve bakınıyordum. Kampüste misin?",
  "zeynep.muh@stu.adu.edu.tr":
    "Kütüphanenin 2. katı bugün çok sakin, kahve molası fikrine açığım.",
  "selin.iibf@stu.adu.edu.tr":
    "Sonunda kampüste enerjisi tutan biri! Bu hafta sonu bir planın var mı?",
};

export async function GET(req: NextRequest) {
  try {
    const userId = await getUserIdFromRequest(req);
    if (!userId) {
      return NextResponse.json({ error: "Oturum gerekli." }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const matchId = searchParams.get("matchId") || "";
    if (!matchId) {
      return NextResponse.json({ error: "matchId gerekli." }, { status: 400 });
    }

    const match = await prisma.match.findUnique({ where: { id: matchId } });
    if (!match || (match.userAId !== userId && match.userBId !== userId)) {
      return NextResponse.json({ error: "Bu sohbete erişim yetkin yok." }, { status: 403 });
    }

    const messages = await prisma.message.findMany({
      where: { matchId },
      orderBy: { createdAt: "asc" },
      take: 100,
    });

    return NextResponse.json({ messages });
  } catch (err) {
    console.error("[messages GET error]", err);
    return NextResponse.json({ error: "Mesajlar getirilemedi." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const userId = await getUserIdFromRequest(req);
    if (!userId) {
      return NextResponse.json({ error: "Oturum gerekli." }, { status: 401 });
    }

    const body = await req.json();
    const matchId = typeof body?.matchId === "string" ? body.matchId : "";
    const content = typeof body?.content === "string" ? body.content.trim() : "";

    if (!matchId || content.length === 0 || content.length > 600) {
      return NextResponse.json({ error: "Geçersiz mesaj." }, { status: 400 });
    }

    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: { userA: true, userB: true },
    });

    if (!match || (match.userAId !== userId && match.userBId !== userId)) {
      return NextResponse.json({ error: "Bu sohbete mesaj atamazsın." }, { status: 403 });
    }

    const message = await prisma.message.create({
      data: {
        matchId,
        senderId: userId,
        content,
      },
    });

    // Test ederken demo profillerden ilk mesajda veritabanına kalıcı yanıt yaz
    const otherUser = match.userAId === userId ? match.userB : match.userA;
    const autoReplyText = SEED_REPLIES[otherUser.email];
    let replyMessage = null;

    if (autoReplyText) {
      const existingReply = await prisma.message.findFirst({
        where: { matchId, senderId: otherUser.id },
      });
      if (!existingReply) {
        replyMessage = await prisma.message.create({
          data: {
            matchId,
            senderId: otherUser.id,
            content: autoReplyText,
          },
        });
      }
    }

    return NextResponse.json({ ok: true, message, replyMessage });
  } catch (err) {
    console.error("[messages POST error]", err);
    return NextResponse.json({ error: "Mesaj gönderilemedi." }, { status: 500 });
  }
}
