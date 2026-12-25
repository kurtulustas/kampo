import { NextRequest, NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  SESSION_COOKIE_NAME,
  clearSessionCookie,
  isAdminEmail,
  verifySessionToken,
} from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (!token) {
      return NextResponse.json({ user: null }, { status: 200 });
    }

    const verified = await verifySessionToken(token);
    if (!verified) {
      const res = NextResponse.json({ user: null, expired: true }, { status: 200 });
      clearSessionCookie(res);
      return res;
    }

    let user = await prisma.user.findUnique({
      where: { id: verified.userId },
    });

    if (!user || user.isBanned) {
      const res = NextResponse.json(
        { user: null, banned: Boolean(user?.isBanned) },
        { status: 200 }
      );
      clearSessionCookie(res);
      return res;
    }

    if (isAdminEmail(user.email) && user.role !== "ADMIN") {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { role: "ADMIN" },
      });
    }

    return NextResponse.json({ user }, { status: 200 });
  } catch (err) {
    unstable_rethrow(err);
    console.error("[auth/me error]", err);
    return NextResponse.json({ user: null }, { status: 200 });
  }
}
