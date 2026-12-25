import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const currentUser = await getSessionUser(req);
    if (!currentUser) {
      return NextResponse.json(
        { error: "Bildirim göndermek için giriş yapmalısın." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const targetType =
      body?.targetType === "NOTE" || body?.targetType === "USER" || body?.targetType === "MESSAGE"
        ? body.targetType
        : "NOTE";
    const targetId = typeof body?.targetId === "string" ? body.targetId.trim() : "";
    const reason = typeof body?.reason === "string" ? body.reason.trim().slice(0, 240) : "";

    if (!targetId || reason.length < 3) {
      return NextResponse.json(
        { error: "Lütfen en az 3 karakterlik bir bildirim sebebi belirt." },
        { status: 400 }
      );
    }

    // Mükerrer açık rapor ve hız sınırı koruması
    const [existingOpen, lastReport] = await Promise.all([
      prisma.report.findFirst({
        where: {
          reporterId: currentUser.id,
          targetType,
          targetId,
          status: "OPEN",
        },
        select: { id: true },
      }),
      prisma.report.findFirst({
        where: { reporterId: currentUser.id },
        orderBy: { createdAt: "desc" },
        select: { createdAt: true },
      }),
    ]);

    if (existingOpen) {
      return NextResponse.json({
        ok: true,
        duplicate: true,
        message: "Bu içerik için bildirimin zaten inceleme sırasında.",
      });
    }

    if (lastReport && Date.now() - lastReport.createdAt.getTime() < 10000) {
      return NextResponse.json(
        { error: "Yeni bir bildirim göndermeden önce birkaç saniye bekle." },
        { status: 429 }
      );
    }

    const report = await prisma.report.create({
      data: {
        reporterId: currentUser.id,
        targetType,
        targetId,
        reason,
      },
    });

    return NextResponse.json({ ok: true, report });
  } catch (err) {
    console.error("[reports POST error]", err);
    return NextResponse.json({ error: "Bildirim gönderilemedi." }, { status: 500 });
  }
}
