import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { prisma } from "@/lib/prisma";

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

        const user = await prisma.user.findUnique({
            where: { id: userId },
        });

        return NextResponse.json({ user }, { status: 200 });
    } catch {
        return NextResponse.json({ user: null }, { status: 200 });
    }
}
