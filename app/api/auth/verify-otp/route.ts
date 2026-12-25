import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  extractUniversityFromEduTr,
  isAdminEmail,
  setSessionCookie,
  signSessionToken,
} from "@/lib/auth";
import { REFERRAL_REWARD_COINS } from "@/lib/blindMatch";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const code = typeof body?.code === "string" ? body.code.trim() : "";
    const acceptTerms = body?.acceptTerms !== false;
    const referralCode =
      typeof body?.referralCode === "string" ? body.referralCode.trim() : "";

    const university = extractUniversityFromEduTr(email);
    if (!university || !/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { error: "Geçerli bir .edu.tr e-postası ve 6 haneli doğrulama kodu gir." },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser?.isBanned) {
      return NextResponse.json(
        { error: "Bu hesap topluluk kuralları gereği askıya alınmıştır." },
        { status: 403 }
      );
    }

    const otpRecord = await prisma.otpCode.findFirst({
      where: {
        email,
        code,
        used: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!otpRecord) {
      return NextResponse.json(
        { error: "Kod hatalı veya süresi dolmuş. Yeni bir kod iste." },
        { status: 401 }
      );
    }

    await prisma.otpCode.update({
      where: { id: otpRecord.id },
      data: { used: true },
    });

    const isNewSignup = !existingUser;
    const shouldBeAdmin = isAdminEmail(email);

    let user = await prisma.user.upsert({
      where: { email },
      update: {
        isVerified: true,
        university,
        ...(shouldBeAdmin ? { role: "ADMIN" } : {}),
        ...(acceptTerms && !existingUser?.termsAcceptedAt
          ? { termsAcceptedAt: new Date() }
          : {}),
      },
      create: {
        email,
        university,
        isVerified: true,
        role: shouldBeAdmin ? "ADMIN" : "USER",
        termsAcceptedAt: acceptTerms ? new Date() : null,
      },
    });

    let referralBonusAwarded = false;

    // Yeni .edu.tr kaydında geçerli davet bağlantısı varsa her iki tarafa +50 Coin tanımla
    if (isNewSignup && referralCode && referralCode !== user.id) {
      try {
        const referrer = await prisma.user.findUnique({
          where: { id: referralCode },
        });
        if (referrer && !referrer.isBanned) {
          const updatedNewUser = await prisma.$transaction(async (tx) => {
            await tx.referralClaim.create({
              data: {
                referredUserId: user.id,
                referrerUserId: referrer.id,
                coinsAwarded: REFERRAL_REWARD_COINS,
              },
            });
            await tx.user.update({
              where: { id: referrer.id },
              data: { coins: { increment: REFERRAL_REWARD_COINS } },
            });
            return tx.user.update({
              where: { id: user.id },
              data: { coins: { increment: REFERRAL_REWARD_COINS } },
            });
          });
          user = updatedNewUser;
          referralBonusAwarded = true;
        }
      } catch {
        // Referral tablosu veya mükerrer kayıt hatası giriş akışını asla engellemez
      }
    }

    const token = await signSessionToken({
      userId: user.id,
      email: user.email,
      university: user.university,
      role: user.role,
    });

    const response = NextResponse.json({
      ok: true,
      user,
      referralBonusAwarded,
    });

    setSessionCookie(response, token);
    return response;
  } catch (err) {
    console.error("[verify-otp error]", err);
    return NextResponse.json(
      { error: "Doğrulama sırasında sunucu hatası oluştu." },
      { status: 500 }
    );
  }
}
