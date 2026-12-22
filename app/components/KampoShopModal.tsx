/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useState } from "react";
import { Crown, Sparkles, Coins, X, Check, Rocket, ShieldCheck } from "lucide-react";
import { SHOP_ITEMS, COIN_PACKAGES, getShopItem, parseBadges, hasBadge, type ShopCategory } from "@/lib/shop";

export interface ShopUser {
  id: string;
  name?: string | null;
  role?: string;
  isPremium?: boolean;
  coins?: number;
  activeCrown?: string | null;
  activeFrame?: string | null;
  activeBadge?: string | null;
  ownedItems?: string[];
  boostedUntil?: string | null;
  photos?: string[];
}

export function KampoShopModal({
  open,
  onClose,
  user,
  onUserUpdated,
}: {
  open: boolean;
  onClose: () => void;
  user: ShopUser | null;
  onUserUpdated: (updated: Record<string, unknown>) => void;
}) {
  const [tab, setTab] = useState<ShopCategory | "coins">("crown");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  if (!open || !user) return null;

  const isAdmin = user.role === "ADMIN";
  const isVip = Boolean(user.isPremium) || isAdmin;
  const owned = new Set(user.ownedItems || []);
  const activeCrownItem = getShopItem(user.activeCrown);
  const activeFrameItem = getShopItem(user.activeFrame);
  const activeBadges = parseBadges(user.activeBadge);
  const avatarUrl = user.photos?.[0];

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }

  async function handleItemAction(itemId: string) {
    setBusyId(itemId);
    try {
      const res = await fetch("/api/shop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "equip_or_buy", itemId }),
      });
      const data = await res.json();
      if (res.ok && data.user) {
        onUserUpdated(data.user);
        showToast(data.message || "Güncellendi!");
      } else {
        showToast(data.error || "İşlem başarısız.");
      }
    } catch {
      showToast("Bağlantı hatası.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleUnequip(slot: "crown" | "frame" | "badge", itemId?: string) {
    setBusyId(`unequip_${slot}_${itemId || ""}`);
    try {
      const res = await fetch("/api/shop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "unequip", slot, itemId }),
      });
      const data = await res.json();
      if (res.ok && data.user) {
        onUserUpdated(data.user);
        showToast("Çıkarıldı.");
      }
    } finally {
      setBusyId(null);
    }
  }

  const visibleItems = SHOP_ITEMS.filter((i) => i.category === tab);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-3">
      <div className="w-full max-w-md max-h-[88vh] flex flex-col rounded-3xl border border-amber-400/25 bg-[#120A0C] text-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/10 bg-gradient-to-r from-[#2A1114] via-[#1B0D10] to-[#120A0C]">
          <div className="flex items-center gap-2">
            <Crown className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-sm font-bold tracking-tight">Kampo Mağaza & VIP</h2>
              <p className="text-[11px] text-amber-200/75">
                {isAdmin ? "Admin Modu • Tüm ürünler ücretsiz" : `${user.coins ?? 0} Kampo Coin`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 border border-amber-400/30 px-2.5 py-1 text-xs font-bold text-amber-300">
              <Coins className="w-3.5 h-3.5" />
              {isAdmin ? "∞" : user.coins ?? 0}
            </span>
            <button
              onClick={onClose}
              className="p-1.5 rounded-full bg-white/5 hover:bg-white/15 text-white/70 hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-4 py-3.5 bg-white/[0.02] border-b border-white/10 flex items-center gap-4">
          <div className="relative flex-shrink-0 mt-1">
            {activeCrownItem && (
              <span
                className={`absolute -top-4 left-1/2 -translate-x-1/2 text-2xl z-10 pointer-events-none ${activeCrownItem.previewClass}`}
              >
                {activeCrownItem.icon}
              </span>
            )}
            <div
              className={`w-16 h-16 rounded-full overflow-hidden bg-white/10 flex items-center justify-center text-lg font-bold ${
                activeFrameItem ? activeFrameItem.previewClass : "ring-2 ring-white/15"
              }`}
            >
              {avatarUrl ? (
                <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <span>{(user.name || "K").slice(0, 1).toUpperCase()}</span>
              )}
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-bold text-sm truncate">{user.name || "Öğrenci"}</span>
              {activeBadges.map((b) => (
                <span key={b.id} className={`text-[10px] px-2 py-0.5 rounded-full ${b.previewClass}`}>
                  {b.icon}
                </span>
              ))}
              {isAdmin && (
                <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-full bg-red-500/20 text-red-300 border border-red-500/30 font-bold">
                  <ShieldCheck className="w-3 h-3" /> ADMIN
                </span>
              )}
            </div>
            <p className="text-[11px] text-white/55 mt-1">
              Birden fazla rozeti aynı anda açıp profilinde yan yana sergileyebilirsin.
            </p>
          </div>
        </div>

        {toast && (
          <div className="mx-4 mt-2.5 rounded-xl bg-amber-400/20 border border-amber-400/40 px-3 py-2 text-xs text-amber-200 font-medium text-center">
            {toast}
          </div>
        )}

        <div className="grid grid-cols-5 gap-1 p-2.5 border-b border-white/10 bg-black/20">
          {[
            { id: "crown", label: "Taçlar" },
            { id: "frame", label: "Çerçeve" },
            { id: "badge", label: "Rozet" },
            { id: "boost", label: "Boost" },
            { id: "coins", label: "Coin Al" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as ShopCategory | "coins")}
              className={`py-1.5 rounded-xl text-[11px] font-semibold transition ${
                tab === t.id
                  ? "bg-gradient-to-r from-amber-400 to-orange-500 text-black shadow"
                  : "bg-white/5 text-white/70 hover:text-white"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
          {tab === "coins" ? (
            <div className="space-y-2.5">
              <div className="rounded-2xl border border-amber-400/30 bg-gradient-to-br from-amber-500/15 to-rose-500/10 p-3.5">
                <div className="flex items-center gap-2 text-amber-300 font-bold text-sm">
                  <Sparkles className="w-4 h-4" />
                  <span>Kampo Coin Paketleri</span>
                </div>
                <p className="text-[11px] text-white/70 mt-1">
                  Ödeme sonrası Coin&apos;lerin veya VIP üyeliğin hesabına anında tanımlanır.
                </p>
              </div>
              {COIN_PACKAGES.map((pkg) => (
                <div
                  key={pkg.id}
                  className={`rounded-2xl border p-3.5 flex items-center justify-between ${
                    pkg.popular
                      ? "border-amber-400/60 bg-amber-400/10"
                      : "border-white/10 bg-white/[0.03]"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-amber-300">{pkg.coins} Coin</span>
                      {pkg.popular && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-400 text-black font-bold">
                          EN POPÜLER
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-white/60">{pkg.label}</p>
                  </div>
                  <button
                    onClick={() =>
                      showToast(
                        `${pkg.coins} Coin (${pkg.priceTl} TL) için ödeme bağlantısı yakında aktif! Admin panelinden anında tanımlanabilir.`
                      )
                    }
                    className="rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-3.5 py-2 text-xs font-bold text-black hover:brightness-110 transition"
                  >
                    {pkg.priceTl} ₺
                  </button>
                </div>
              ))}
            </div>
          ) : (
            visibleItems.map((item) => {
              const isEquipped =
                item.category === "badge"
                  ? hasBadge(user.activeBadge, item.id)
                  : user.activeCrown === item.id || user.activeFrame === item.id;
              const isFreeForMe = isAdmin || owned.has(item.id) || (isVip && item.vipFree);
              const lockedAdmin = item.adminOnly && !isAdmin;

              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-3 flex items-center justify-between gap-3 ${
                    isEquipped
                      ? "border-amber-400/60 bg-amber-400/10"
                      : "border-white/10 bg-white/[0.03]"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-black/40 border border-white/10 flex items-center justify-center flex-shrink-0 text-xl">
                      {item.category === "frame" ? (
                        <div className={`w-7 h-7 rounded-full bg-white/10 ${item.previewClass}`} />
                      ) : item.category === "badge" ? (
                        <span className={`text-[9px] px-1.5 py-0.5 rounded-full text-center leading-tight ${item.previewClass}`}>
                          {item.icon}
                        </span>
                      ) : (
                        <span className={item.category === "crown" ? item.previewClass : ""}>
                          {item.icon}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold truncate">{item.name}</span>
                        {item.adminOnly && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-red-500/20 text-red-300 font-bold">
                            ÖZEL
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-white/55 line-clamp-2">{item.description}</p>
                    </div>
                  </div>

                  {isEquipped ? (
                    <button
                      disabled={busyId !== null}
                      onClick={() => handleUnequip(item.category as "crown" | "frame" | "badge", item.id)}
                      className="flex-shrink-0 rounded-xl border border-amber-400/40 bg-amber-400/15 px-3 py-1.5 text-[11px] font-bold text-amber-200 hover:bg-amber-400/25 flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" /> Çıkar
                    </button>
                  ) : lockedAdmin ? (
                    <span className="flex-shrink-0 text-[10px] text-white/40 font-semibold px-2">
                      Sadece Admin
                    </span>
                  ) : (
                    <button
                      disabled={busyId !== null}
                      onClick={() => handleItemAction(item.id)}
                      className="flex-shrink-0 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-3 py-1.5 text-[11px] font-bold text-black hover:brightness-110 transition flex items-center gap-1"
                    >
                      {item.category === "boost" && <Rocket className="w-3 h-3" />}
                      {isAdmin
                        ? "Ücretsiz"
                        : isFreeForMe
                        ? "Kuşan"
                        : `${item.priceCoins} Coin`}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
