import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { prisma } from "@/lib/prisma";
import { SHOP_ITEMS, getShopItem } from "@/lib/shop";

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

export async function GET(req: NextRequest) {
  const userId = await getUserIdFromRequest(req);
  if (!userId) {
    return NextResponse.json({ error: "Giriş yapmalısın." }, { status: 401 });
  }
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    return NextResponse.json({ error: "Kullanıcı bulunamadı." }, { status: 404 });
  }
  return NextResponse.json({
    items: SHOP_ITEMS,
    wallet: {
      coins: user.coins,
      isPremium: user.isPremium,
      isAdmin: user.role === "ADMIN",
      ownedItems: user.ownedItems,
      activeCrown: user.activeCrown,
      activeFrame: user.activeFrame,
      activeBadge: user.activeBadge,
      boostedUntil: user.boostedUntil,
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const userId = await getUserIdFromRequest(req);
    if (!userId) {
      return NextResponse.json({ error: "Giriş yapmalısın." }, { status: 401 });
    }
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.isBanned) {
      return NextResponse.json({ error: "Yetkisiz işlem." }, { status: 403 });
    }

    const body = await req.json();
    const action = body?.action as string;
    const itemId = body?.itemId as string | undefined;
    const isAdmin = user.role === "ADMIN";

    if (action === "unequip") {
      const slot = body?.slot as "crown" | "frame" | "badge";
      if (slot === "badge") {
        const current = (user.activeBadge || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        const next = itemId ? current.filter((b) => b !== itemId) : [];
        const updated = await prisma.user.update({
          where: { id: user.id },
          data: { activeBadge: next.length > 0 ? next.join(",") : null },
        });
        return NextResponse.json({ ok: true, user: updated });
      }
      const data = slot === "crown" ? { activeCrown: null } : { activeFrame: null };
      const updated = await prisma.user.update({ where: { id: user.id }, data });
      return NextResponse.json({ ok: true, user: updated });
    }

    const item = getShopItem(itemId);
    if (!item) {
      return NextResponse.json({ error: "Ürün bulunamadı." }, { status: 404 });
    }

    if (item.adminOnly && !isAdmin) {
      return NextResponse.json({ error: "Bu ürün sadece Kampo yöneticilerine özeldir." }, { status: 403 });
    }

    if (item.category === "boost") {
      if (!isAdmin && user.coins < item.priceCoins) {
        return NextResponse.json(
          { error: `Yetersiz Kampo Coin! (${item.priceCoins} Coin gerekli)` },
          { status: 400 }
        );
      }
      const durationMs = isAdmin ? 24 * 60 * 60 * 1000 : 30 * 60 * 1000;
      const updated = await prisma.user.update({
        where: { id: user.id },
        data: {
          coins: isAdmin ? user.coins : user.coins - item.priceCoins,
          boostedUntil: new Date(Date.now() + durationMs),
        },
      });
      return NextResponse.json({ ok: true, user: updated, message: "Spotlight Boost aktif!" });
    }

    const alreadyOwned =
      isAdmin || user.ownedItems.includes(item.id) || (user.isPremium && item.vipFree);

    let newCoins = user.coins;
    let newOwned = user.ownedItems;

    if (!alreadyOwned) {
      if (user.coins < item.priceCoins) {
        return NextResponse.json(
          { error: `Yetersiz Kampo Coin! (${item.priceCoins} Coin gerekli)` },
          { status: 400 }
        );
      }
      newCoins = user.coins - item.priceCoins;
      newOwned = Array.from(new Set([...user.ownedItems, item.id]));
    }

    let equipData: Record<string, string> = {};
    if (item.category === "crown") {
      equipData = { activeCrown: item.id };
    } else if (item.category === "frame") {
      equipData = { activeFrame: item.id };
    } else if (item.category === "badge") {
      const existing = (user.activeBadge || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const merged = Array.from(new Set([...existing, item.id]));
      equipData = { activeBadge: merged.join(",") };
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        coins: newCoins,
        ownedItems: newOwned,
        ...equipData,
      },
    });

    return NextResponse.json({
      ok: true,
      user: updated,
      message: isAdmin ? "Admin ücretsiz eklendi!" : alreadyOwned ? "Kuşanıldı!" : "Satın alındı ve kuşanıldı!",
    });
  } catch (err) {
    console.error("[shop POST error]", err);
    return NextResponse.json({ error: "İşlem başarısız." }, { status: 500 });
  }
}
