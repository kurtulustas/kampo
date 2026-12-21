import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { prisma } from "@/lib/prisma";

function getSecretKey() {
    const secret = process.env.JWT_SECRET || "kampo-dev-fallback-secret-key-change-in-prod";
    return new TextEncoder().encode(secret);
}

async function getUserIdFromRequest(req: NextRequest): Promise<string | null> {
    const token = req.cookies.get("kampo_session")?.value;
    if (!token) return null;
    try {
        const { payload } = await jwtVerify(token, getSecretKey());
        return typeof payload.userId === "string" ? payload.userId : null;
    } catch {
        return null;
    }
}

export async function PATCH(req: NextRequest) {
    try {
        const userId = await getUserIdFromRequest(req);
        if (!userId) {
            return NextResponse.json({ error: "Oturum bulunamadı." }, { status: 401 });
        }

        const body = await req.json();

        const data: {
            name?: string;
            age?: number;
            faculty?: string;
            department?: string;
            bio?: string;
            intentMode?: string;
            hideSameDepartment?: boolean;
            interests?: string[];
            promptQuestion?: string;
            promptAnswer?: string;
            isOnboarded?: boolean;
        } = {};

        if (typeof body.name === "string" && body.name.trim().length >= 2) {
            data.name = body.name.trim();
        }
        if (typeof body.age === "number" && body.age >= 17 && body.age <= 35) {
            data.age = Math.floor(body.age);
        }
        if (typeof body.faculty === "string") data.faculty = body.faculty.trim();
        if (typeof body.department === "string") data.department = body.department.trim();
        if (typeof body.bio === "string") data.bio = body.bio.trim();
        if (
            typeof body.intentMode === "string" &&
            ["DATING", "STUDY_COFFEE", "EVENT_BUDDY"].includes(body.intentMode)
        ) {
            data.intentMode = body.intentMode;
        }
        if (typeof body.hideSameDepartment === "boolean") {
            data.hideSameDepartment = body.hideSameDepartment;
        }
        if (Array.isArray(body.interests)) {
            data.interests = body.interests.filter((x: unknown): x is string => typeof x === "string");
        }
        if (typeof body.promptQuestion === "string") data.promptQuestion = body.promptQuestion.trim();
        if (typeof body.promptAnswer === "string") data.promptAnswer = body.promptAnswer.trim();
        if (typeof body.isOnboarded === "boolean") data.isOnboarded = body.isOnboarded;

        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data,
        });

        return NextResponse.json({ ok: true, user: updatedUser });
    } catch (err) {
        console.error("[profile PATCH error]", err);
        return NextResponse.json({ error: "Profil güncellenemedi." }, { status: 500 });
    }
}
