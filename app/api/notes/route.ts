import { NextRequest, NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { GOLDEN_NOTE_COST } from "@/lib/shop";
import type { NoteReactionCounts, NoteReactionKind } from "@/lib/types";

const NOTE_USER_SELECT = {
  id: true,
  name: true,
  department: true,
  role: true,
  photos: true,
  isPremium: true,
  activeCrown: true,
  activeFrame: true,
  activeBadge: true,
  boostedUntil: true,
  updatedAt: true,
  streakState: {
    select: {
      lastActiveAt: true,
    },
  },
} as const;

const ACTIVE_WINDOW_MS = 15 * 60 * 1000; // Son 15 dk içinde aktif olanlar "Kampüste aktif"
const NOTE_COOLDOWN_MS = 15 * 1000; // 15 sn spam koruması

function isReactionKind(v: string): v is NoteReactionKind {
  return v === "SPARK" || v === "JOIN" || v === "COFFEE";
}

export async function GET(req: NextRequest) {
  try {
    const viewer = await getSessionUser(req);
    const university = viewer?.university || "ADU";
    const nowMs = Date.now();

    const rawNotes = await prisma.campusNote
      .findMany({
        where: {
          university,
          user: {
            isBanned: false,
          },
        },
        orderBy: [{ isGolden: "desc" }, { createdAt: "desc" }],
        take: 40,
        include: {
          user: {
            select: NOTE_USER_SELECT,
          },
          reactions: {
            select: {
              userId: true,
              kind: true,
            },
          },
        },
      })
      .catch(async () => {
        // Tablo henüz push edilmemişse geriye dönük güvenli sorgu
        const fallbackNotes = await prisma.campusNote.findMany({
          where: { university, user: { isBanned: false } },
          orderBy: [{ isGolden: "desc" }, { createdAt: "desc" }],
          take: 40,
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
                boostedUntil: true,
                updatedAt: true,
              },
            },
          },
        });
        return fallbackNotes.map((n) => ({
          ...n,
          user: { ...n.user, streakState: null },
          reactions: [] as Array<{ userId: string; kind: string }>,
        }));
      });

    const notes = rawNotes.map((n) => {
      const counts: NoteReactionCounts = { SPARK: 0, JOIN: 0, COFFEE: 0 };
      const myReactions: NoteReactionKind[] = [];

      for (const r of n.reactions) {
        if (isReactionKind(r.kind)) {
          counts[r.kind] += 1;
          if (viewer && r.userId === viewer.id) {
            myReactions.push(r.kind);
          }
        }
      }

      const lastSeen =
        n.user.streakState?.lastActiveAt ?? n.user.updatedAt ?? n.createdAt;
      const isAuthorActive = nowMs - new Date(lastSeen).getTime() <= ACTIVE_WINDOW_MS;

      const {
        updatedAt: _uAt,
        streakState: _sState,
        ...publicAuthor
      } = n.user;
      void _uAt;
      void _sState;

      return {
        id: n.id,
        userId: n.userId,
        university: n.university,
        spot: n.spot,
        content: n.content,
        isGolden: n.isGolden,
        createdAt: n.createdAt,
        user: publicAuthor,
        reactionCounts: counts,
        myReactions,
        isAuthorActive,
      };
    });

    return NextResponse.json({ notes });
  } catch (err) {
    unstable_rethrow(err);
    console.error("[notes GET error]", err);
    return NextResponse.json({ error: "Notlar alınamadı." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json(
        { error: "Not bırakmak için giriş yapmalısın." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const spot =
      typeof body?.spot === "string" && body.spot.trim()
        ? body.spot.trim().slice(0, 60)
        : "Merkez Kampüs";
    const content = typeof body?.content === "string" ? body.content.trim() : "";
    const wantGolden = Boolean(body?.isGolden);

    if (content.length < 1 || content.length > 240) {
      return NextResponse.json(
        { error: "Not 1 ile 240 karakter arasında olmalı." },
        { status: 400 }
      );
    }

    // Hafif spam ve hız sınırı koruması (Admin hariç)
    if (user.role !== "ADMIN") {
      const latestNote = await prisma.campusNote.findFirst({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        select: { content: true, createdAt: true },
      });

      if (latestNote) {
        const diffMs = Date.now() - latestNote.createdAt.getTime();
        if (diffMs < NOTE_COOLDOWN_MS) {
          const waitSec = Math.ceil((NOTE_COOLDOWN_MS - diffMs) / 1000);
          return NextResponse.json(
            { error: `Yeni bir not paylaşmadan önce ${waitSec} saniye bekle.` },
            { status: 429 }
          );
        }
        if (
          diffMs < 5 * 60 * 1000 &&
          latestNote.content.toLowerCase() === content.toLowerCase()
        ) {
          return NextResponse.json(
            { error: "Aynı notu tekrar paylaştın, farklı bir şey yaz." },
            { status: 400 }
          );
        }
      }
    }

    const isAdminOrVip = user.role === "ADMIN" || user.isPremium;
    if (wantGolden && !isAdminOrVip && user.coins < GOLDEN_NOTE_COST) {
      return NextResponse.json(
        {
          error: `Altın Not için ${GOLDEN_NOTE_COST} Kampo Coin gerekli (VIP ve Adminlere ücretsiz).`,
          needCoins: true,
        },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      let updatedCoins = user.coins;
      if (wantGolden && !isAdminOrVip) {
        const updatedUser = await tx.user.update({
          where: { id: user.id },
          data: { coins: { decrement: GOLDEN_NOTE_COST } },
          select: { coins: true },
        });
        updatedCoins = updatedUser.coins;
      }

      const createdNote = await tx.campusNote.create({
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
              boostedUntil: true,
            },
          },
        },
      });

      return { note: createdNote, coins: updatedCoins };
    });

    await prisma.userStreak
      .upsert({
        where: { userId: user.id },
        update: { lastActiveAt: new Date() },
        create: { userId: user.id, streak: 0, lastActiveAt: new Date() },
      })
      .catch(() => null);

    return NextResponse.json({
      ok: true,
      note: {
        ...result.note,
        reactionCounts: { SPARK: 0, JOIN: 0, COFFEE: 0 },
        myReactions: [],
        isAuthorActive: true,
      },
      coins: result.coins,
    });
  } catch (err) {
    console.error("[notes POST error]", err);
    return NextResponse.json({ error: "Not kaydedilemedi." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ error: "Giriş yapmalısın." }, { status: 401 });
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
