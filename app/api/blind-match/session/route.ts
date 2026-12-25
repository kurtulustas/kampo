import { NextRequest, NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import type { BlindMessage, BlindSession, User } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSessionUser, serializePublicUser } from "@/lib/auth";
import {
  BLIND_REVEAL_MESSAGE_THRESHOLD,
  BLIND_REVEAL_SECONDS_THRESHOLD,
} from "@/lib/blindMatch";
import { formatClockTime, type BlindSessionPayload } from "@/lib/types";

type LoadedBlindSession = BlindSession & {
  userA: User;
  userB: User;
  messages: BlindMessage[];
};

function buildBlindSessionPayload(
  session: LoadedBlindSession,
  viewer: User
): BlindSessionPayload {
  const isA = session.userAId === viewer.id;
  const partner = isA ? session.userB : session.userA;
  const myAlias = isA ? session.aliasA : session.aliasB;
  const partnerAlias = isA ? session.aliasB : session.aliasA;
  const myRevealAccepted = isA ? session.userAReveal : session.userBReveal;
  const partnerRevealAccepted = isA ? session.userBReveal : session.userAReveal;

  const nowMs = Date.now();
  const elapsedSeconds = Math.max(
    0,
    Math.floor((nowMs - session.createdAt.getTime()) / 1000)
  );
  const remainingSessionSeconds = Math.max(
    0,
    Math.floor((session.expiresAt.getTime() - nowMs) / 1000)
  );
  const totalMessages = session.messages.length;
  const canReveal =
    totalMessages >= BLIND_REVEAL_MESSAGE_THRESHOLD ||
    elapsedSeconds >= BLIND_REVEAL_SECONDS_THRESHOLD;

  const isRevealed = session.status === "REVEALED";
  const status: "ACTIVE" | "REVEALED" | "ENDED" =
    session.status === "REVEALED"
      ? "REVEALED"
      : session.status === "ENDED" || remainingSessionSeconds <= 0
        ? "ENDED"
        : "ACTIVE";

  return {
    id: session.id,
    university: session.university,
    myAlias,
    partnerAlias,
    partnerHint: partner.faculty?.trim() || `${session.university} Kampüsü`,
    partnerCosmetics: {
      activeCrown: partner.activeCrown,
      activeFrame: partner.activeFrame,
    },
    icebreaker: session.icebreaker,
    status,
    myRevealAccepted,
    partnerRevealAccepted,
    canReveal,
    messagesNeededForReveal: Math.max(0, BLIND_REVEAL_MESSAGE_THRESHOLD - totalMessages),
    secondsNeededForReveal: Math.max(0, BLIND_REVEAL_SECONDS_THRESHOLD - elapsedSeconds),
    totalMessages,
    elapsedSeconds,
    remainingSessionSeconds,
    matchId: session.matchId,
    partnerProfile: isRevealed
      ? serializePublicUser(partner, new Set(viewer.interests))
      : null,
    messages: session.messages.map((m) => ({
      id: m.id,
      sender: m.senderId === viewer.id ? "me" : "them",
      content: m.content,
      time: formatClockTime(m.createdAt.toISOString()),
    })),
  };
}

async function loadSessionForUser(
  sessionId: string | null,
  userId: string
): Promise<LoadedBlindSession | null> {
  if (sessionId) {
    const found = await prisma.blindSession.findUnique({
      where: { id: sessionId },
      include: {
        userA: true,
        userB: true,
        messages: { orderBy: { createdAt: "asc" }, take: 120 },
      },
    });
    if (!found || (found.userAId !== userId && found.userBId !== userId)) {
      return null;
    }
    return found;
  }

  return prisma.blindSession.findFirst({
    where: {
      OR: [{ userAId: userId }, { userBId: userId }],
      status: "ACTIVE",
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
    include: {
      userA: true,
      userB: true,
      messages: { orderBy: { createdAt: "asc" }, take: 120 },
    },
  });
}

export async function GET(req: NextRequest) {
  try {
    const currentUser = await getSessionUser(req);
    if (!currentUser) {
      return NextResponse.json({ error: "Oturum gerekli." }, { status: 401 });
    }

    const sessionId = req.nextUrl.searchParams.get("sessionId");
    const session = await loadSessionForUser(sessionId, currentUser.id);
    if (!session) {
      return NextResponse.json({ session: null });
    }

    if (session.status === "ACTIVE" && session.expiresAt.getTime() <= Date.now()) {
      await prisma.blindSession.update({
        where: { id: session.id },
        data: { status: "ENDED" },
      });
      session.status = "ENDED";
    }

    return NextResponse.json({
      session: buildBlindSessionPayload(session, currentUser),
    });
  } catch (err) {
    unstable_rethrow(err);
    console.error("[blind-match/session GET error]", err);
    return NextResponse.json({ error: "Kör sohbet bilgisi alınamadı." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const currentUser = await getSessionUser(req);
    if (!currentUser) {
      return NextResponse.json({ error: "Oturum gerekli." }, { status: 401 });
    }

    const body = await req.json();
    const sessionId = typeof body?.sessionId === "string" ? body.sessionId.trim() : "";
    const action = body?.action as "message" | "reveal" | "leave";

    if (!sessionId) {
      return NextResponse.json({ error: "sessionId gerekli." }, { status: 400 });
    }

    const session = await loadSessionForUser(sessionId, currentUser.id);
    if (!session) {
      return NextResponse.json({ error: "Oturum bulunamadı." }, { status: 404 });
    }

    if (action === "leave") {
      if (session.status === "ACTIVE") {
        await prisma.blindSession.update({
          where: { id: session.id },
          data: { status: "ENDED" },
        });
        session.status = "ENDED";
      }
      return NextResponse.json({
        ok: true,
        session: buildBlindSessionPayload(session, currentUser),
      });
    }

    if (session.status === "ENDED" || session.expiresAt.getTime() <= Date.now()) {
      if (session.status === "ACTIVE") {
        await prisma.blindSession.update({
          where: { id: session.id },
          data: { status: "ENDED" },
        });
        session.status = "ENDED";
      }
      return NextResponse.json(
        { error: "Bu Kör Eşleşme oturumu sona erdi." },
        { status: 400 }
      );
    }

    if (action === "message") {
      const content = typeof body?.content === "string" ? body.content.trim() : "";
      if (content.length < 1 || content.length > 400) {
        return NextResponse.json(
          { error: "Mesaj 1 ile 400 karakter arasında olmalı." },
          { status: 400 }
        );
      }

      // Anti-flood koruması
      const myLastMsg = [...session.messages]
        .reverse()
        .find((m) => m.senderId === currentUser.id);
      if (myLastMsg && Date.now() - myLastMsg.createdAt.getTime() < 700) {
        return NextResponse.json(
          { error: "Çok hızlı mesaj gönderiyorsun, bir saniye bekle." },
          { status: 429 }
        );
      }

      await prisma.blindMessage.create({
        data: {
          sessionId: session.id,
          senderId: currentUser.id,
          content,
        },
      });

      const refreshed = await loadSessionForUser(session.id, currentUser.id);
      return NextResponse.json({
        ok: true,
        session: refreshed ? buildBlindSessionPayload(refreshed, currentUser) : null,
      });
    }

    if (action === "reveal") {
      const elapsedSeconds = Math.floor(
        (Date.now() - session.createdAt.getTime()) / 1000
      );
      const canReveal =
        session.messages.length >= BLIND_REVEAL_MESSAGE_THRESHOLD ||
        elapsedSeconds >= BLIND_REVEAL_SECONDS_THRESHOLD;

      if (!canReveal) {
        return NextResponse.json(
          { error: "Kimlik açma kilidi henüz dolmadı." },
          { status: 400 }
        );
      }

      const isA = session.userAId === currentUser.id;
      const nextAReveal = isA ? true : session.userAReveal;
      const nextBReveal = isA ? session.userBReveal : true;
      const bothAccepted = nextAReveal && nextBReveal;

      await prisma.$transaction(async (tx) => {
        let matchId = session.matchId;

        if (bothAccepted && !matchId) {
          const [uA, uB] = [session.userAId, session.userBId].sort();
          const existingMatch = await tx.match.findUnique({
            where: { userAId_userBId: { userAId: uA, userBId: uB } },
          });

          if (existingMatch) {
            matchId = existingMatch.id;
          } else {
            const createdMatch = await tx.match.create({
              data: { userAId: uA, userBId: uB },
            });
            matchId = createdMatch.id;

            await tx.message.create({
              data: {
                matchId: createdMatch.id,
                senderId: currentUser.id,
                content: "21.00 Kör Eşleşme'de kimliklerimizi açtık, selam!",
              },
            });
          }
        }

        await tx.blindSession.update({
          where: { id: session.id },
          data: {
            userAReveal: nextAReveal,
            userBReveal: nextBReveal,
            ...(bothAccepted ? { status: "REVEALED", matchId } : {}),
          },
        });
      });

      const refreshed = await loadSessionForUser(session.id, currentUser.id);
      return NextResponse.json({
        ok: true,
        revealed: bothAccepted,
        session: refreshed ? buildBlindSessionPayload(refreshed, currentUser) : null,
      });
    }

    return NextResponse.json({ error: "Geçersiz işlem." }, { status: 400 });
  } catch (err) {
    console.error("[blind-match/session POST error]", err);
    return NextResponse.json({ error: "İşlem tamamlanamadı." }, { status: 500 });
  }
}
