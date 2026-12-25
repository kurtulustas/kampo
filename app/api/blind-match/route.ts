import { NextRequest, NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser, isAdminEmail } from "@/lib/auth";
import {
  generateMysteryAlias,
  getIstanbulBlindWindow,
  pickRandomIcebreaker,
} from "@/lib/blindMatch";

const SESSION_DURATION_MS = 15 * 60 * 1000; // 15 dakika aktif kör sohbet süresi
const STALE_QUEUE_MS = 2 * 60 * 60 * 1000; // 2 saatten eski kuyruk kayıtlarını temizle

export async function GET(req: NextRequest) {
  try {
    const currentUser = await getSessionUser(req);
    const windowInfo = getIstanbulBlindWindow();
    const now = new Date();
    const university = currentUser?.university || "ADU";

    // Süresi dolan oturum ve eski kuyruk kayıtlarını sessizce temizle
    await Promise.all([
      prisma.blindQueueEntry
        .deleteMany({
          where: { joinedAt: { lt: new Date(now.getTime() - STALE_QUEUE_MS) } },
        })
        .catch(() => null),
      prisma.blindSession
        .updateMany({
          where: { status: "ACTIVE", expiresAt: { lt: now } },
          data: { status: "ENDED" },
        })
        .catch(() => null),
    ]);

    const [queueCount, myQueue, myActiveSession] = await Promise.all([
      prisma.blindQueueEntry
        .count({
          where: {
            university,
            user: { isBanned: false, role: { not: "ADMIN" } },
          },
        })
        .catch(() => 0),
      currentUser
        ? prisma.blindQueueEntry
            .findUnique({ where: { userId: currentUser.id } })
            .catch(() => null)
        : Promise.resolve(null),
      currentUser
        ? prisma.blindSession
            .findFirst({
              where: {
                OR: [{ userAId: currentUser.id }, { userBId: currentUser.id }],
                status: "ACTIVE",
                expiresAt: { gt: now },
              },
              orderBy: { createdAt: "desc" },
              select: { id: true },
            })
            .catch(() => null)
        : Promise.resolve(null),
    ]);

    return NextResponse.json({
      ...windowInfo,
      queueCount,
      inQueue: Boolean(myQueue),
      activeSessionId: myActiveSession?.id ?? null,
      isAdmin: Boolean(
        currentUser && (currentUser.role === "ADMIN" || isAdminEmail(currentUser.email))
      ),
    });
  } catch (err) {
    unstable_rethrow(err);
    console.error("[blind-match GET error]", err);
    return NextResponse.json({ error: "Kör Eşleşme durumu alınamadı." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const currentUser = await getSessionUser(req);
    if (!currentUser) {
      return NextResponse.json(
        { error: "Kör Eşleşme'ye katılmak için giriş yapmalısın." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const action = body?.action === "leave" ? "leave" : "join";

    if (action === "leave") {
      await prisma.blindQueueEntry
        .deleteMany({ where: { userId: currentUser.id } })
        .catch(() => null);
      return NextResponse.json({ ok: true, inQueue: false });
    }

    // KURAL: Admin hesapları gerçek öğrenci Kör Eşleşme havuzuna ASLA girmez
    if (currentUser.role === "ADMIN" || isAdminEmail(currentUser.email)) {
      return NextResponse.json(
        {
          error:
            "Admin hesapları öğrenci havuzuna dahil edilmez. Kart üzerindeki 'Admin Önizleme' butonunu kullanabilirsin.",
        },
        { status: 403 }
      );
    }

    const windowInfo = getIstanbulBlindWindow();
    if (!windowInfo.isWindowOpen) {
      return NextResponse.json(
        {
          error:
            "21.00 Kör Eşleşme havuzu her akşam 21:00 – 22:00 (TSİ) saatleri arasında açılır.",
        },
        { status: 400 }
      );
    }

    const now = new Date();

    // Zaten devam eden bir aktif oturumu varsa doğrudan onu döndür
    const existingSession = await prisma.blindSession.findFirst({
      where: {
        OR: [{ userAId: currentUser.id }, { userBId: currentUser.id }],
        status: "ACTIVE",
        expiresAt: { gt: now },
      },
      orderBy: { createdAt: "desc" },
    });

    if (existingSession) {
      return NextResponse.json({
        ok: true,
        paired: true,
        inQueue: false,
        sessionId: existingSession.id,
      });
    }

    // Zaten eşleşmiş olduğu kişileri tekrar kör eşleşmede çıkarma
    const myMatches = await prisma.match.findMany({
      where: {
        OR: [{ userAId: currentUser.id }, { userBId: currentUser.id }],
      },
      select: { userAId: true, userBId: true },
    });
    const matchedIds = new Set<string>();
    for (const m of myMatches) {
      matchedIds.add(m.userAId);
      matchedIds.add(m.userBId);
    }

    // Aynı üniversiteden sırada bekleyen uygun öğrencileri getir
    const waitingEntries = await prisma.blindQueueEntry.findMany({
      where: {
        university: currentUser.university,
        userId: { not: currentUser.id },
        user: {
          isBanned: false,
          role: { not: "ADMIN" },
        },
      },
      orderBy: { joinedAt: "asc" },
      include: { user: true },
      take: 30,
    });

    const myDept = currentUser.department?.toLowerCase().trim() || "";

    const compatibleEntry = waitingEntries.find((entry) => {
      if (entry.user.role === "ADMIN" || isAdminEmail(entry.user.email)) return false;
      if (matchedIds.has(entry.userId)) return false;

      if (myDept && entry.user.department) {
        const otherDept = entry.user.department.toLowerCase().trim();
        const sameDept = otherDept.includes(myDept) || myDept.includes(otherDept);
        if (sameDept && (currentUser.hideSameDepartment || entry.hideSameDepartment)) {
          return false;
        }
      }
      return true;
    });

    if (compatibleEntry) {
      const pairedSession = await prisma.$transaction(async (tx) => {
        const claimed = await tx.blindQueueEntry.deleteMany({
          where: { id: compatibleEntry.id, userId: compatibleEntry.userId },
        });
        if (claimed.count === 0) {
          return null;
        }

        await tx.blindQueueEntry.deleteMany({
          where: { userId: currentUser.id },
        });

        const firstAlias = generateMysteryAlias();
        const secondAlias = generateMysteryAlias(firstAlias.num);

        return tx.blindSession.create({
          data: {
            university: currentUser.university,
            userAId: compatibleEntry.userId,
            userBId: currentUser.id,
            aliasA: firstAlias.alias,
            aliasB: secondAlias.alias,
            icebreaker: pickRandomIcebreaker(),
            expiresAt: new Date(now.getTime() + SESSION_DURATION_MS),
          },
        });
      });

      if (pairedSession) {
        return NextResponse.json({
          ok: true,
          paired: true,
          inQueue: false,
          sessionId: pairedSession.id,
        });
      }
    }

    // Uygun aday henüz yoksa sıraya ekle
    await prisma.blindQueueEntry.upsert({
      where: { userId: currentUser.id },
      update: {
        university: currentUser.university,
        department: currentUser.department,
        hideSameDepartment: currentUser.hideSameDepartment,
      },
      create: {
        userId: currentUser.id,
        university: currentUser.university,
        department: currentUser.department,
        hideSameDepartment: currentUser.hideSameDepartment,
      },
    });

    return NextResponse.json({
      ok: true,
      paired: false,
      inQueue: true,
      sessionId: null,
    });
  } catch (err) {
    console.error("[blind-match POST error]", err);
    return NextResponse.json({ error: "Kör Eşleşme işlemi başarısız." }, { status: 500 });
  }
}
