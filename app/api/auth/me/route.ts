import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { prisma } from "@/lib/prisma";

const ADMIN_EMAILS = ["251001320@stu.adu.edu.tr"];

function getSecretKey() {
    const secret = process.env.JWT_SECRET || "kampo-dev-fallback-secret-key-change-in-prod";
    return new TextEncoder().encode(secret);
}

export async function GET(req: NextRequest) {
    try {
        const token = req.cookies.get("kampo_session")?.value;
        if (!token) {
            return NextResponse.json({ user: null }, { status: 200 });
        }

        const { payload } = await jwtVerify(token, getSecretKey());
        const userId = typeof payload.userId === "string" ? payload.userId : null;
        if (!userId) {
            return NextResponse.json({ user: null }, { status: 200 });
        }

        let user = await prisma.user.findUnique({
            where: { id: userId },
        });

        if (!user || user.isBanned) {
            return NextResponse.json({ user: null, banned: Boolean(user?.isBanned) }, { status: 200 });
        }

        if (ADMIN_EMAILS.includes(user.email) && user.role !== "ADMIN") {
            user = await prisma.user.update({
                where: { id: user.id },
                data: { role: "ADMIN" },
            });
        }

        return NextResponse.json({ user }, { status: 200 });
    } catch {
        return NextResponse.json({ user: null }, { status: 200 });
    }
}
