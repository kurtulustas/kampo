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
    const user = userId ? await prisma.user.findUnique({ where: { id: userId } }) : null;
    const university = user?.university || "ADU";

    const notes = await prisma.campusNote.findMany({
      where: { university },
      orderBy: [{ isGolden: "desc" }, { createdAt: "desc" }],
      take: 30,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            department: true,
            role: true,
            photos: true,
            isPremium: true,
            activeCrown: true,
            activeFrame: true,
            activeBadge: true,
          },
        },
      },
    });

    return NextResponse.json({ notes });
  } catch (err) {
    console.error("[notes GET error]", err);
    return NextResponse.json({ error: "Notlar alınamadı." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const userId = await getUserIdFromRequest(req);
    if (!userId) {
      return NextResponse.json({ error: "Not bırakmak için giriş yapmalısın." }, { status: 401 });
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.isBanned) {
      return NextResponse.json({ error: "Kullanıcı bulunamadı veya yetkisiz." }, { status: 403 });
    }

    const body = await req.json();
    const spot =
      typeof body?.spot === "string" && body.spot.trim() ? body.spot.trim() : "Merkez Kampüs";
    const content = typeof body?.content === "string" ? body.content.trim() : "";
    const wantGolden = Boolean(body?.isGolden);

    if (content.length < 1 || content.length > 240) {
      return NextResponse.json(
        { error: "Not 1 ile 240 karakter arasında olmalı." },
        { status: 400 }
      );
    }

    const isAdminOrVip = user.role === "ADMIN" || user.isPremium;
    if (wantGolden && !isAdminOrVip) {
      if (user.coins < 30) {
        return NextResponse.json(
          { error: "Altın Not için 30 Kampo Coin gerekli (VIP ve Adminlere ücretsiz)." },
          { status: 400 }
        );
      }
      await prisma.user.update({
        where: { id: user.id },
        data: { coins: { decrement: 30 } },
      });
    }

    const note = await prisma.campusNote.create({
      data: {
        userId: user.id,
        university: user.university,
        spot,
        content,
        isGolden: wantGolden,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            department: true,
            role: true,
            photos: true,
            isPremium: true,
            activeCrown: true,
            activeFrame: true,
            activeBadge: true,
          },
        },
      },
    });

    return NextResponse.json({ ok: true, note });
  } catch (err) {
    console.error("[notes POST error]", err);
    return NextResponse.json({ error: "Not kaydedilemedi." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const userId = await getUserIdFromRequest(req);
    if (!userId) {
      return NextResponse.json({ error: "Giriş yapmalısın." }, { status: 401 });
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return NextResponse.json({ error: "Kullanıcı bulunamadı." }, { status: 404 });
    }

    const id = req.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Silinecek not ID'si eksik." }, { status: 400 });
    }

    const note = await prisma.campusNote.findUnique({ where: { id } });
    if (!note) {
      return NextResponse.json({ error: "Not bulunamadı." }, { status: 404 });
    }

    if (note.userId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Bu notu silme yetkin yok." }, { status: 403 });
    }

    await prisma.campusNote.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[notes DELETE error]", err);
    return NextResponse.json({ error: "Not silinemedi." }, { status: 500 });
  }
}
