import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { prisma } from "@/lib/prisma";

function getSecretKey() {
    const secret = process.env.JWT_SECRET || "kampo-dev-fallback-secret-key-change-in-prod";
    return new TextEncoder().encode(secret);
}

export async function POST(req: NextRequest) {
    try {
        const token = req.cookies.get("kampo_session")?.value;
        if (!token) return NextResponse.json({ error: "Giriş yapmalısın." }, { status: 401 });

        const { payload } = await jwtVerify(token, getSecretKey());
        const userId = typeof payload.userId === "string" ? payload.userId : null;
        if (!userId) return NextResponse.json({ error: "Geçersiz oturum." }, { status: 401 });

        const body = await req.json();
        const targetType = ["NOTE", "USER", "MESSAGE"].includes(body?.targetType) ? body.targetType : "NOTE";
        const targetId = typeof body?.targetId === "string" ? body.targetId : "";
        const reason = typeof body?.reason === "string" ? body.reason.trim().slice(0, 240) : "";

        if (!targetId || reason.length < 3) {
            return NextResponse.json({ error: "Geçerli bir bildirim sebebi yaz." }, { status: 400 });
        }

        const report = await prisma.report.create({
            data: { reporterId: userId, targetType, targetId, reason },
        });

        return NextResponse.json({ ok: true, report });
    } catch (err) {
        console.error("[reports POST error]", err);
        return NextResponse.json({ error: "Bildirim gönderilemedi." }, { status: 500 });
    }
}
