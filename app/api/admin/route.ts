import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const admin = await requireAdminUser(req);
  if (!admin) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
  }

  const [userCount, noteCount, matchCount, openReportCount, users, notes, reports] =
    await Promise.all([
      prisma.user.count(),
      prisma.campusNote.count(),
      prisma.match.count(),
      prisma.report.count({ where: { status: "OPEN" } }),
      prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        take: 60,
        select: {
          id: true,
          email: true,
          name: true,
          department: true,
          role: true,
          isBanned: true,
          isPremium: true,
          coins: true,
          photos: true,
          activeCrown: true,
          activeFrame: true,
          activeBadge: true,
          recoveryGmail: true,
          recoveryPhone: true,
          createdAt: true,
        },
      }),
      prisma.campusNote.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
        include: { user: { select: { name: true, email: true } } },
      }),
      prisma.report.findMany({
        orderBy: { createdAt: "desc" },
        take: 40,
        include: { reporter: { select: { name: true, email: true } } },
      }),
    ]);

  return NextResponse.json({
    stats: { userCount, noteCount, matchCount, openReportCount },
    users,
    notes,
    reports,
  });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdminUser(req);
  if (!admin) {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
  }

  const body = await req.json();
  const action = body?.action;
  const targetId = typeof body?.targetId === "string" ? body.targetId : "";

  if (action === "TOGGLE_BAN" && targetId) {
    const target = await prisma.user.findUnique({ where: { id: targetId } });
    if (!target || target.role === "ADMIN") {
      return NextResponse.json({ error: "Admin hesabı engellenemez." }, { status: 400 });
    }
    const updated = await prisma.user.update({
      where: { id: targetId },
      data: { isBanned: !target.isBanned },
    });
    return NextResponse.json({ ok: true, isBanned: updated.isBanned });
  }

  if (action === "TOGGLE_PREMIUM" && targetId) {
    const target = await prisma.user.findUnique({ where: { id: targetId } });
    if (!target) {
      return NextResponse.json({ error: "Kullanıcı bulunamadı." }, { status: 404 });
    }
    const updated = await prisma.user.update({
      where: { id: targetId },
      data: { isPremium: !target.isPremium },
    });
    return NextResponse.json({ ok: true, isPremium: updated.isPremium });
  }

  if (action === "ADD_COINS" && targetId) {
    const amount = typeof body?.amount === "number" ? body.amount : 500;
    const updated = await prisma.user.update({
      where: { id: targetId },
      data: { coins: { increment: amount } },
    });
    return NextResponse.json({ ok: true, coins: updated.coins });
  }

  if (action === "DELETE_USER" && targetId) {
    const target = await prisma.user.findUnique({ where: { id: targetId } });
    if (!target || target.role === "ADMIN") {
      return NextResponse.json({ error: "Admin hesabı silinemez." }, { status: 400 });
    }
    await prisma.user.delete({ where: { id: targetId } });
    return NextResponse.json({ ok: true });
  }

  if (action === "DELETE_NOTE" && targetId) {
    await prisma.campusNote.delete({ where: { id: targetId } }).catch(() => null);
    return NextResponse.json({ ok: true });
  }

  if (action === "RESOLVE_REPORT" && targetId) {
    await prisma.report.update({
      where: { id: targetId },
      data: { status: "RESOLVED" },
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "DISMISS_REPORT" && targetId) {
    await prisma.report.update({
      where: { id: targetId },
      data: { status: "DISMISSED" },
    });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Geçersiz işlem." }, { status: 400 });
}
