import { NextResponse } from "next/server";
import { Resend } from "resend";
import { prisma } from "@/lib/prisma";

function extractUniversityFromEduTr(email: string): string | null {
  const normalized = email.trim().toLowerCase();
  if (!normalized.endsWith(".edu.tr")) return null;

  const domainPart = normalized.split("@")[1];
  if (!domainPart) return null;

  const withoutSuffix = domainPart.replace(/\.edu\.tr$/, "");
  const segments = withoutSuffix.split(".").filter(Boolean);
  const code = segments[segments.length - 1];
  return code ? code.toUpperCase() : null;
}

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

    await prisma.otpCode.updateMany({
      where: { email, used: false },
      data: { used: true },
    });

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.otpCode.create({
      data: { email, code, expiresAt },
    });

    const resendKey = process.env.RESEND_API_KEY;
    const fromEmail = process.env.RESEND_FROM_EMAIL || "Kampo <onboarding@resend.dev>";

    if (resendKey) {
      const resend = new Resend(resendKey);
      const { error: mailError } = await resend.emails.send({
        from: fromEmail,
        to: email,
        subject: `Kampo Doğrulama Kodun: ${code}`,
        html: `
          <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#080607;color:#F8F4F0;padding:32px;border-radius:16px;max-width:420px;margin:0 auto;">
            <h2 style="margin:0 0 8px;color:#FF3B30;">kampo</h2>
            <p style="margin:0 0 20px;color:#BEB1AC;font-size:14px;">${universityCode} kampüs girişin için 6 haneli doğrulama kodun:</p>
            <div style="font-size:32px;font-weight:800;letter-spacing:8px;background:#140E10;border:1px solid #2A1C20;padding:16px;text-align:center;border-radius:12px;color:#FFFFFF;">
              ${code}
            </div>
            <p style="margin:18px 0 0;color:#8E807C;font-size:12px;">Bu kod 10 dakika geçerlidir. Giriş talebinde bulunmadıysan bu maili yoksayabilirsin.</p>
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
