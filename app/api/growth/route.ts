import { NextRequest, NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { DAILY_STREAK_REWARDS } from "@/lib/blindMatch";

const COOLDOWN_24H_MS = 24 * 60 * 60 * 1000;
const STREAK_EXPIRY_48H_MS = 48 * 60 * 60 * 1000;

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ growth: null }, { status: 200 });
    }

    const now = new Date();

    // Son aktif zamanı güncelle (Kampüste aktif göstergesi için)
    const [streakRecord, referralClaims] = await Promise.all([
      prisma.userStreak
        .upsert({
          where: { userId: user.id },
          update: { lastActiveAt: now },
          create: { userId: user.id, streak: 0, lastActiveAt: now },
        })
        .catch(() => null),
      prisma.referralClaim
        .findMany({
          where: { referrerUserId: user.id },
          select: { coinsAwarded: true },
        })
        .catch(() => []),
    ]);

    const lastClaimed = streakRecord?.lastClaimedAt ?? null;
    const elapsedSinceClaim = lastClaimed
      ? now.getTime() - lastClaimed.getTime()
      : Infinity;

    const canClaimDaily = elapsedSinceClaim >= COOLDOWN_24H_MS;
    const streakBroken = lastClaimed !== null && elapsedSinceClaim > STREAK_EXPIRY_48H_MS;
    const effectiveStreak = streakBroken ? 0 : streakRecord?.streak ?? 0;

    const nextDayIndex = effectiveStreak % DAILY_STREAK_REWARDS.length;
    const todayRewardCoins = DAILY_STREAK_REWARDS[nextDayIndex];
    const nextClaimAt =
      !canClaimDaily && lastClaimed
        ? new Date(lastClaimed.getTime() + COOLDOWN_24H_MS).toISOString()
        : null;

    const referralCount = referralClaims.length;
    const referralCoinsEarned = referralClaims.reduce(
      (acc, r) => acc + r.coinsAwarded,
      0
    );

    return NextResponse.json({
      growth: {
        streak: effectiveStreak,
        canClaimDaily,
        nextClaimAt,
        todayRewardCoins,
        rewardsSchedule: [...DAILY_STREAK_REWARDS],
        inviteCode: user.id,
        referralCount,
        referralCoinsEarned,
      },
    });
  } catch (err) {
    unstable_rethrow(err);
    console.error("[growth GET error]", err);
    return NextResponse.json({ error: "Büyüme verileri alınamadı." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ error: "Giriş yapmalısın." }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    if (body?.action !== "claim_daily") {
      return NextResponse.json({ error: "Geçersiz işlem." }, { status: 400 });
    }

    const now = new Date();

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.userStreak.findUnique({
        where: { userId: user.id },
      });

      if (existing?.lastClaimedAt) {
        const diff = now.getTime() - existing.lastClaimedAt.getTime();
        if (diff < COOLDOWN_24H_MS) {
          const remainMin = Math.ceil((COOLDOWN_24H_MS - diff) / 60000);
          const remainHr = Math.floor(remainMin / 60);
          const remM = remainMin % 60;
          return {
            cooldownError: `Günlük ödülünü zaten aldın. Yeni ödül için ${remainHr} sa ${remM} dk kaldı.`,
          };
        }
      }

      const prevStreak =
        existing?.lastClaimedAt &&
        now.getTime() - existing.lastClaimedAt.getTime() <= STREAK_EXPIRY_48H_MS
          ? existing.streak
          : 0;

      const nextStreak = (prevStreak % DAILY_STREAK_REWARDS.length) + 1;
      const rewardCoins = DAILY_STREAK_REWARDS[nextStreak - 1];

      await tx.userStreak.upsert({
        where: { userId: user.id },
        update: {
          streak: nextStreak,
          lastClaimedAt: now,
          lastActiveAt: now,
        },
        create: {
          userId: user.id,
          streak: nextStreak,
          lastClaimedAt: now,
          lastActiveAt: now,
        },
      });

      const updatedUser = await tx.user.update({
        where: { id: user.id },
        data: { coins: { increment: rewardCoins } },
        select: { coins: true },
      });

      return {
        cooldownError: null,
        streak: nextStreak,
        rewardCoins,
        coins: updatedUser.coins,
        nextClaimAt: new Date(now.getTime() + COOLDOWN_24H_MS).toISOString(),
      };
    });

    if (result.cooldownError) {
      return NextResponse.json({ error: result.cooldownError }, { status: 429 });
    }

    return NextResponse.json({
      ok: true,
      streak: result.streak,
      rewardCoins: result.rewardCoins,
      coins: result.coins,
      nextClaimAt: result.nextClaimAt,
    });
  } catch (err) {
    console.error("[growth POST error]", err);
    return NextResponse.json(
      { error: "Günlük ödül alınırken bir hata oluştu." },
      { status: 500 }
    );
  }
}
