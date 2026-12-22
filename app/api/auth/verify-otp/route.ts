import { NextResponse } from "next/server";
import { SignJWT } from "jose";
import { prisma } from "@/lib/prisma";

const ADMIN_EMAILS = ["251001320@stu.adu.edu.tr"];

function extractUniversityFromEduTr(email: string): string {
    const domainPart = email.split("@")[1] || "";
    const withoutSuffix = domainPart.replace(/\.edu\.tr$/, "");
    const segments = withoutSuffix.split(".").filter(Boolean);
    return (segments[segments.length - 1] || "EDU").toUpperCase();
}

function getSecretKey() {
    const secret = process.env.JWT_SECRET || "kampo-dev-fallback-secret-key-change-in-prod";
    return new TextEncoder().encode(secret);
}

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
        const code = typeof body?.code === "string" ? body.code.trim() : "";
        const acceptTerms = body?.acceptTerms === true;

        if (!email.endsWith(".edu.tr") || !/^\d{6}$/.test(code)) {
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

        const university = extractUniversityFromEduTr(email);
        const isAdminEmail = ADMIN_EMAILS.includes(email);

        const user = await prisma.user.upsert({
            where: { email },
            update: {
                isVerified: true,
                university,
                ...(isAdminEmail ? { role: "ADMIN" } : {}),
                ...(acceptTerms && !existingUser?.termsAcceptedAt ? { termsAcceptedAt: new Date() } : {}),
            },
            create: {
                email,
                university,
                isVerified: true,
                role: isAdminEmail ? "ADMIN" : "USER",
                termsAcceptedAt: acceptTerms ? new Date() : null,
            },
        });

        const token = await new SignJWT({
            userId: user.id,
            email: user.email,
            university: user.university,
            role: user.role,
        })
            .setProtectedHeader({ alg: "HS256" })
            .setIssuedAt()
            .setExpirationTime("30d")
            .sign(getSecretKey());

        const response = NextResponse.json({
            ok: true,
            user,
        });

        response.cookies.set("kampo_session", token, {
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
            path: "/",
            maxAge: 60 * 60 * 24 * 30,
        });

        return response;
    } catch (err) {
        console.error("[verify-otp error]", err);
        return NextResponse.json(
            { error: "Doğrulama sırasında sunucu hatası oluştu." },
            { status: 500 }
        );
    }
}
