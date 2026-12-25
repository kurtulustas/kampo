import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clearSessionCookie, getSessionUser } from "@/lib/auth";

export async function PATCH(req: NextRequest) {
  try {
    const currentUser = await getSessionUser(req);
    if (!currentUser) {
      return NextResponse.json({ error: "Oturum bulunamadı. Lütfen tekrar giriş yap." }, { status: 401 });
    }

    const body = await req.json();
    const data: Record<string, unknown> = {};

    if (typeof body.name === "string" && body.name.trim().length >= 2) {
      data.name = body.name.trim().slice(0, 40);
    }
    if (typeof body.age === "number" && body.age >= 17 && body.age <= 35) {
      data.age = Math.floor(body.age);
    }
    if (typeof body.faculty === "string") {
      data.faculty = body.faculty.trim().slice(0, 80);
    }
    if (typeof body.department === "string") {
      data.department = body.department.trim().slice(0, 80);
    }
    if (typeof body.bio === "string") {
      data.bio = body.bio.trim().slice(0, 280);
    }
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
      data.interests = body.interests
        .filter((x: unknown): x is string => typeof x === "string" && x.trim().length > 0)
        .slice(0, 12);
    }
    if (Array.isArray(body.photos)) {
      const validPhotos = body.photos
        .filter(
          (x: unknown): x is string =>
            typeof x === "string" &&
            x.length > 0 &&
            x.length < 650000 &&
            (x.startsWith("data:image/") || x.startsWith("https://"))
        )
        .slice(0, 4);
      data.photos = validPhotos;
    }
    if (typeof body.promptQuestion === "string") {
      data.promptQuestion = body.promptQuestion.trim().slice(0, 120);
    }
    if (typeof body.promptAnswer === "string") {
      data.promptAnswer = body.promptAnswer.trim().slice(0, 200);
    }
    if (typeof body.isOnboarded === "boolean") {
      data.isOnboarded = body.isOnboarded;
    }
    if (body.acceptTerms === true) {
      data.termsAcceptedAt = new Date();
    }
    if (typeof body.mfaEnabled === "boolean") {
      data.mfaEnabled = body.mfaEnabled;
    }

    if (typeof body.recoveryGmail === "string") {
      const g = body.recoveryGmail.trim().toLowerCase();
      if (!g) {
        data.recoveryGmail = null;
      } else if (/^[^\s@]+@gmail\.com$/.test(g)) {
        data.recoveryGmail = g;
      } else {
        return NextResponse.json(
          { error: "Geçerli bir @gmail.com adresi gir." },
          { status: 400 }
        );
      }
    }

    if (typeof body.recoveryPhone === "string") {
      const cleaned = body.recoveryPhone.replace(/[\s()-]/g, "");
      if (!cleaned) {
        data.recoveryPhone = null;
      } else if (/^(\+90|0)?5\d{9}$/.test(cleaned)) {
        const normalized = cleaned.startsWith("+90")
          ? cleaned
          : cleaned.startsWith("0")
            ? `+9${cleaned}`
            : `+90${cleaned}`;
        data.recoveryPhone = normalized;
      } else {
        return NextResponse.json(
          { error: "Geçerli bir Türkiye cep telefonu gir (05XX...)." },
          { status: 400 }
        );
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id: currentUser.id },
      data,
    });

    return NextResponse.json({ ok: true, user: updatedUser });
  } catch (err: unknown) {
    const prismaErr = err as { code?: string };
    if (prismaErr?.code === "P2002") {
      return NextResponse.json(
        { error: "Bu Gmail veya telefon numarası başka bir hesaba bağlı." },
        { status: 409 }
      );
    }
    console.error("[profile PATCH error]", err);
    return NextResponse.json({ error: "Profil güncellenemedi." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const currentUser = await getSessionUser(req);
    if (!currentUser) {
      return NextResponse.json({ error: "Oturum bulunamadı." }, { status: 401 });
    }

    await prisma.user.delete({ where: { id: currentUser.id } });

    const res = NextResponse.json({ ok: true });
    clearSessionCookie(res);
    return res;
  } catch (err) {
    console.error("[profile DELETE error]", err);
    return NextResponse.json({ error: "Hesap silinemedi." }, { status: 500 });
  }
}
