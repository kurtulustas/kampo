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
      orderBy: { createdAt: "desc" },
      take: 25,
      include: {
        user: {
          select: { name: true, department: true },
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
    if (!user) {
      return NextResponse.json({ error: "Kullanıcı bulunamadı." }, { status: 404 });
    }

    const body = await req.json();
    const spot =
      typeof body?.spot === "string" && body.spot.trim() ? body.spot.trim() : "Merkez Kampüs";
    const content = typeof body?.content === "string" ? body.content.trim() : "";

    if (content.length < 3 || content.length > 240) {
      return NextResponse.json(
        { error: "Not 3 ile 240 karakter arasında olmalı." },
        { status: 400 }
      );
    }

    const note = await prisma.campusNote.create({
      data: {
        userId: user.id,
        university: user.university,
        spot,
        content,
      },
      include: {
        user: {
          select: { name: true, department: true },
        },
      },
    });

    return NextResponse.json({ ok: true, note });
  } catch (err) {
    console.error("[notes POST error]", err);
    return NextResponse.json({ error: "Not kaydedilemedi." }, { status: 500 });
  }
}
