import { NextResponse } from "next/server";
import { Resend } from "resend";
import { prisma } from "@/lib/prisma";
import { extractUniversityFromEduTr } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

    const universityCode = extractUniversityFromEduTr(email);
    if (!universityCode) {
      return NextResponse.json(
        {
          error:
            "Kampo'ya yalnızca geçerli bir .edu.tr üniversite e-postası ile kayıt olunabilir.",
        },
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

    await prisma.otpCode.updateMany({
      where: { email, used: false },
      data: { used: true },
    });

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.otpCode.create({
      data: { email, code, expiresAt },
    });

    const resendKey = process.env.RESEND_API_KEY?.trim();
    const fromEmail = process.env.RESEND_FROM_EMAIL?.trim() || "Kampo <onboarding@resend.dev>";

    if (resendKey) {
      const resend = new Resend(resendKey);
      const { error: mailError } = await resend.emails.send({
        from: fromEmail,
        to: email,
        subject: `Kampo Doğrulama Kodun: ${code}`,
        html: `
          <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#09090B;color:#FAFAFA;padding:32px;border-radius:20px;border:1px solid rgba(255,255,255,0.1);max-width:420px;margin:0 auto;">
            <div style="display:inline-block;background:#CCFF00;color:#09090B;font-weight:900;font-size:12px;letter-spacing:2px;padding:4px 10px;border-radius:999px;margin-bottom:14px;">KAMPO // ${universityCode}</div>
            <p style="margin:0 0 20px;color:#A1A1AA;font-size:14px;">Kampüs girişin için 6 haneli tek kullanımlık doğrulama kodun:</p>
            <div style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:32px;font-weight:800;letter-spacing:10px;background:#111114;border:1px solid rgba(204,255,0,0.35);padding:18px;text-align:center;border-radius:14px;color:#CCFF00;">
              ${code}
            </div>
            <p style="margin:18px 0 0;color:#71717A;font-size:12px;">Bu kod 10 dakika geçerlidir. Giriş talebinde bulunmadıysan bu e-postayı yoksayabilirsin.</p>
          </div>
        `,
      });

      if (mailError) {
        console.error("[Resend error]", mailError);
        return NextResponse.json(
          { error: "Doğrulama e-postası gönderilemedi. Resend ayarlarını kontrol et." },
          { status: 502 }
        );
      }
    } else {
      console.log(`[Kampo OTP] ${email} (${universityCode}) -> Kod: ${code}`);
    }

    return NextResponse.json({
      ok: true,
      email,
      universityCode,
      expiresAt,
      message: resendKey
        ? "Doğrulama kodu üniversite e-postana gönderildi."
        : "Doğrulama kodu oluşturuldu (geliştirme modunda terminalde).",
    });
  } catch (err) {
    console.error("[send-otp error]", err);
    return NextResponse.json(
      { error: "Doğrulama kodu oluşturulurken bir hata oluştu." },
      { status: 500 }
    );
  }
}
