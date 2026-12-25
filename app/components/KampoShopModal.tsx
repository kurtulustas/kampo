"use client";

import React, { useMemo, useState } from "react";
import { Check, Coins, ExternalLink, Sparkles, X } from "lucide-react";
import {
  COIN_PACKAGES,
  SHOP_ITEMS,
  VIP_PLAN,
  getPaymentCheckoutUrl,
  getShopItem,
  hasBadge,
  type ShopCategory,
  type ShopItem,
} from "@/lib/shop";
import type { CosmeticSubject, KampoUser } from "@/lib/types";
import { useToast } from "./ToastProvider";
import {
  BadgeVectorIcon,
  ShopItemVectorPreview,
  UserAvatarWithCosmetics,
  UserBadges,
  hasPremiumPresence,
} from "./UserAvatarWithCosmetics";

export function KampoShopModal({
  open,
  initialTab = "crown",
  nowMs,
  onClose,
  user,
  onUserUpdated,
}: {
  open: boolean;
  initialTab?: ShopCategory | "coins";
  nowMs?: number | null;
  onClose: () => void;
  user: KampoUser | null;
  onUserUpdated: (updated: KampoUser) => void;
}) {
  const toast = useToast();
  const [tab, setTab] = useState<ShopCategory | "coins">(initialTab);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [hoveredItem, setHoveredItem] = useState<ShopItem | null>(null);

  const previewUser: CosmeticSubject | null = useMemo(() => {
    if (!user) return null;
    if (!hoveredItem) return user;

    if (hoveredItem.category === "crown") {
      return { ...user, activeCrown: hoveredItem.id };
    }
    if (hoveredItem.category === "frame") {
      return { ...user, activeFrame: hoveredItem.id };
    }
    if (hoveredItem.category === "badge") {
      const existing = (user.activeBadge || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const merged = Array.from(new Set([...existing, hoveredItem.id])).join(",");
      return { ...user, activeBadge: merged };
    }
    return user;
  }, [user, hoveredItem]);

  if (!open || !user) return null;

  const currentUser = user;
  const isAdmin = currentUser.role === "ADMIN";
  const isVip = Boolean(currentUser.isPremium) || isAdmin;
  const owned = new Set(currentUser.ownedItems || []);
  const premiumLook = hasPremiumPresence(previewUser);

  const equippedCrown = getShopItem(currentUser.activeCrown);
  const equippedFrame = getShopItem(currentUser.activeFrame);
  const stageAccent =
    hoveredItem?.accentHex ||
    equippedCrown?.accentHex ||
    equippedFrame?.accentHex ||
    "#38BDF8";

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
        toast.success(data.message || "Kozmetik güncellendi.");
      } else {
        toast.error(data.error || "İşlem başarısız.");
        if (res.status === 400) {
          setTab("coins");
        }
      }
    } catch {
      toast.error("Bağlantı hatası.");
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
        toast.info("Kozmetik çıkarıldı.");
      }
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setBusyId(null);
    }
  }

  function handleCheckoutClick(planKey: string, title: string, priceTl: number) {
    const checkoutUrl = getPaymentCheckoutUrl(planKey, currentUser.email);
    if (checkoutUrl) {
      window.open(checkoutUrl, "_blank", "noopener,noreferrer");
      toast.info(`${title} ödeme sayfası yeni sekmede açıldı.`);
      return;
    }

    toast.vip(
      `${title} (${priceTl} ₺) online ödeme entegrasyonu yakında aktif. Admin Paneli üzerinden anında tanımlanabilir.`
    );
  }

  const visibleItems = SHOP_ITEMS.filter((i) => i.category === tab);
  const isTwoColGrid = tab === "crown" || tab === "frame" || tab === "badge";

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-60 flex items-center justify-center bg-[#040407]/78 backdrop-blur-xl p-3"
    >
      {/* Modal Arkası Yumuşak Atmosferik Işık */}
      <div
        aria-hidden="true"
        style={{
          background: `radial-gradient(circle, ${stageAccent}24 0%, transparent 68%)`,
        }}
        className="pointer-events-none fixed w-120 h-120 rounded-full blur-3xl transition-all duration-500"
      />

      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[456px] max-h-[89vh] flex flex-col rounded-[30px] border border-white/12 bg-[#0E0E13]/98 text-[#FAFAFA] shadow-[0_32px_100px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(255,255,255,0.08)] overflow-hidden animate-modal-pop"
      >
        {/* Üst Başlık Çubuğu */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.07] bg-[#121218]/90">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-white/[0.06] border border-white/12 flex items-center justify-center text-[#CCFF00]">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-xs font-extrabold tracking-tight text-zinc-100">
                KAMPO KOZMETİK ATÖLYESİ
              </h2>
              <p className="font-mono text-[9.5px] text-zinc-400">
                {isAdmin
                  ? "Admin Modu · Tüm Koleksiyon Ücretsiz"
                  : currentUser.isPremium
                    ? "VIP All-Access Aktif"
                    : "Koleksiyonluk Dekor & Çerçeveler"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab("coins")}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.11] border border-white/14 px-2.5 py-1 font-mono text-xs font-bold text-zinc-100 transition tabular-nums"
            >
              <Coins className="w-3.5 h-3.5 text-[#CCFF00]" />
              <span>{isAdmin ? "∞" : currentUser.coins}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full bg-white/[0.05] border border-white/10 hover:bg-white/[0.12] text-zinc-400 hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* === MERKEZİ HERO STAGE (CANLI VİTRİN SAHNESİ) === */}
        <div className="relative px-5 pt-6 pb-4 border-b border-white/[0.07] bg-linear-to-b from-[#15151E] via-[#101016] to-[#0E0E13] flex flex-col items-center text-center overflow-hidden shrink-0">
          {/* Dinamik Renk Değiştiren Spot Işığı */}
          <div
            aria-hidden="true"
            style={{
              background: `radial-gradient(circle, ${stageAccent}3D 0%, ${stageAccent}12 42%, transparent 72%)`,
            }}
            className="pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 w-56 h-44 rounded-full blur-xl transition-all duration-300"
          />

          {hoveredItem && (
            <span className="absolute top-2.5 right-3.5 rounded-full bg-white/[0.07] border border-white/12 px-2 py-0.5 font-mono text-[8.5px] font-semibold uppercase tracking-wider text-zinc-300">
              Önizleme: {hoveredItem.name.split(" (")[0]}
            </span>
          )}

          {/* Büyük Merkez Avatar (92px + Taşan Parlak SVG Dekorasyon) */}
          <div className="relative z-10 my-1.5">
            <UserAvatarWithCosmetics
              user={previewUser}
              size="xl"
              showBoostBadge
              nowMs={nowMs}
              useLogoFallback
            />
          </div>

          {/* Merkez İsim & Düzenli Mücevher Rozet Sırası */}
          <div className="relative z-10 mt-2.5 space-y-1.5 max-w-[340px]">
            <h3
              className={`text-base font-extrabold tracking-tight ${
                premiumLook ? "kampo-name-shimmer" : "text-zinc-100"
              }`}
            >
              {currentUser.name || "Öğrenci"}
            </h3>

            <div className="flex justify-center">
              <UserBadges
                user={previewUser}
                size="xs"
                centered
                showBoostPill
                nowMs={nowMs}
              />
            </div>
          </div>
        </div>

        {/* Rafine Koyu Cam Sekme Kontrolü (Sıfır Neon Buton Kirliliği) */}
        <div className="px-3.5 pt-2.5 pb-1 bg-[#0E0E13] shrink-0">
          <div className="grid grid-cols-5 gap-1 p-1 rounded-2xl bg-[#09090C] border border-white/[0.08]">
            {[
              { id: "crown", label: "Dekor" },
              { id: "frame", label: "Çerçeve" },
              { id: "badge", label: "Rozet" },
              { id: "boost", label: "Boost" },
              { id: "coins", label: "VIP & Coin" },
            ].map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setHoveredItem(null);
                    setTab(t.id as ShopCategory | "coins");
                  }}
                  className={`relative py-1.5 rounded-xl text-[11px] font-semibold transition ${
                    active
                      ? "bg-white/[0.11] text-white border border-white/14 shadow-sm"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <span>{t.label}</span>
                  {active && (
                    <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-3 h-[2px] rounded-full bg-[#CCFF00]" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* === ÜRÜN VİTRİNİ (2 SÜTUNLU CANLI PORTRE IZGARASI) === */}
        <div className="flex-1 overflow-y-auto p-3.5">
          {tab === "coins" ? (
            <div className="space-y-3">
              {/* VIP ALL-ACCESS KARTI (Tek Ana #CCFF00 CTA) */}
              <div className="relative rounded-3xl border border-white/14 bg-linear-to-br from-[#191B14] via-[#13131A] to-[#111720] p-4 space-y-3 overflow-hidden shadow-lg">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-12 -right-12 w-40 h-40 rounded-full bg-[#CCFF00]/12 blur-2xl"
                />

                <div className="relative z-10 flex items-start justify-between gap-2">
                  <div>
                    <div className="inline-flex items-center gap-1 rounded-full bg-[#CCFF00]/15 border border-[#CCFF00]/40 text-[#CCFF00] px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider">
                      <BadgeVectorIcon badgeId="vip" className="w-2.5 h-2.5" />
                      <span>{VIP_PLAN.badge}</span>
                    </div>
                    <h3 className="text-base font-extrabold tracking-tight text-white mt-1.5">
                      {VIP_PLAN.name}
                    </h3>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-lg font-black text-white tabular-nums">
                      {VIP_PLAN.priceTl} ₺
                    </div>
                    <div className="font-mono text-[9.5px] text-zinc-400">
                      / {VIP_PLAN.periodLabel}
                    </div>
                  </div>
                </div>

                <ul className="relative z-10 space-y-1.5">
                  {VIP_PLAN.perks.map((perk) => (
                    <li
                      key={perk}
                      className="flex items-start gap-2 text-[11px] text-zinc-300 leading-snug"
                    >
                      <Check className="w-3.5 h-3.5 text-[#CCFF00] shrink-0 mt-0.5" />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>

                {isAdmin ? (
                  <div className="w-full rounded-2xl border border-sky-400/35 bg-sky-400/10 py-2.5 text-center font-mono text-[11px] font-bold text-sky-300">
                    Admin Hesabı · Tüm VIP Ayrıcalıkları Açık
                  </div>
                ) : currentUser.isPremium ? (
                  <div className="w-full rounded-2xl border border-[#CCFF00]/40 bg-[#CCFF00]/12 py-2.5 text-center font-mono text-[11px] font-bold text-[#CCFF00]">
                    VIP All-Access Üyeliğin Aktif ✓
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      handleCheckoutClick(VIP_PLAN.id, VIP_PLAN.name, VIP_PLAN.priceTl)
                    }
                    className="w-full rounded-2xl bg-[#CCFF00] py-2.5 text-xs font-extrabold text-[#09090B] hover:brightness-105 transition shadow-[0_8px_24px_rgba(204,255,0,0.22)] inline-flex items-center justify-center gap-1.5"
                  >
                    <span>VIP Ayrıcalıklarını Başlat — {VIP_PLAN.priceTl} ₺</span>
                    <ExternalLink className="w-3 h-3 opacity-75" />
                  </button>
                )}
              </div>

              {/* COİN PAKETLERİ (Rafine Cam Kartlar) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-0.5">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                    KAMPO COIN PAKETLERİ
                  </span>
                  <span className="font-mono text-[10px] text-zinc-500">ANINDA BAKİYE</span>
                </div>

                {COIN_PACKAGES.map((pkg) => (
                  <div
                    key={pkg.id}
                    className={`rounded-2xl border p-3.5 flex items-center justify-between gap-3 ${
                      pkg.popular
                        ? "border-white/22 bg-[#16161E]"
                        : "border-white/10 bg-[#121217]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono font-extrabold text-sm text-zinc-100 tabular-nums">
                          {pkg.coins} Coin
                        </span>
                        {pkg.bonusCoins && (
                          <span className="font-mono text-[9px] px-1.5 py-0.5 rounded-full bg-sky-400/14 border border-sky-400/35 text-sky-300 font-bold">
                            +{pkg.bonusCoins} Bonus
                          </span>
                        )}
                        {pkg.popular && (
                          <span className="font-mono text-[8.5px] px-2 py-0.5 rounded-full bg-[#CCFF00]/15 border border-[#CCFF00]/40 text-[#CCFF00] font-bold">
                            POPÜLER
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-0.5">{pkg.label}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handleCheckoutClick(
                          pkg.id,
                          `${pkg.coins} Kampo Coin`,
                          pkg.priceTl
                        )
                      }
                      className="shrink-0 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 px-3.5 py-2 font-mono text-xs font-bold text-zinc-100 transition tabular-nums"
                    >
                      {pkg.priceTl} ₺
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : isTwoColGrid ? (
            /* 2 SÜTUNLU CANLI GÖRSEL KOZMETİK IZGARASI */
            <div className="grid grid-cols-2 gap-2.5">
              {visibleItems.map((item) => {
                const isEquipped =
                  item.category === "badge"
                    ? hasBadge(currentUser.activeBadge, item.id)
                    : currentUser.activeCrown === item.id ||
                      currentUser.activeFrame === item.id;
                const isFreeForMe =
                  isAdmin || owned.has(item.id) || Boolean(isVip && item.vipFree);
                const lockedAdmin = Boolean(item.adminOnly && !isAdmin);

                return (
                  <div
                    key={item.id}
                    onMouseEnter={() => setHoveredItem(item)}
                    onMouseLeave={() => setHoveredItem(null)}
                    className={`group relative rounded-2xl border p-3 flex flex-col justify-between gap-2.5 overflow-hidden transition-all ${
                      isEquipped
                        ? "border-[#CCFF00]/45 bg-[#141714] shadow-[0_0_24px_rgba(204,255,0,0.08)]"
                        : "border-white/[0.09] bg-[#131319] hover:border-white/22 hover:bg-[#17171F]"
                    }`}
                  >
                    {/* Ürün İmzası Arka Spot Işığı */}
                    <div
                      aria-hidden="true"
                      style={{
                        background: `radial-gradient(circle, ${item.accentHex}2E 0%, transparent 72%)`,
                      }}
                      className="pointer-events-none absolute -top-4 left-1/2 -translate-x-1/2 w-28 h-24 rounded-full blur-md opacity-70 group-hover:opacity-100 transition-opacity"
                    />

                    {/* Üst Etiket Satırı */}
                    <div className="relative z-10 flex items-center justify-between min-h-[16px]">
                      {item.vipFree && !item.adminOnly ? (
                        <span className="font-mono text-[8px] px-1.5 py-0.5 rounded-md bg-amber-400/14 border border-amber-300/35 text-amber-200 font-bold">
                          VIP
                        </span>
                      ) : item.adminOnly ? (
                        <span className="font-mono text-[8px] px-1.5 py-0.5 rounded-md bg-sky-400/14 border border-sky-300/35 text-sky-300 font-bold">
                          KURUCU
                        </span>
                      ) : (
                        <span />
                      )}

                      {isEquipped && (
                        <span className="w-2 h-2 rounded-full bg-[#CCFF00] shadow-[0_0_8px_#CCFF00]" />
                      )}
                    </div>

                    {/* Canlı Mini Avatar / Rozet Sahnesi */}
                    <div className="relative z-10 py-2 flex items-center justify-center min-h-[68px]">
                      <ShopItemVectorPreview item={item} user={currentUser} />
                    </div>

                    {/* Başlık & Kısa Açıklama */}
                    <div className="relative z-10 text-center space-y-1">
                      <div className="text-xs font-bold text-zinc-100 leading-tight truncate">
                        {item.name.split(" (")[0]}
                      </div>
                      <p className="text-[10.5px] text-zinc-400 line-clamp-2 leading-snug min-h-[28px]">
                        {item.description}
                      </p>
                    </div>

                    {/* Rafine Koyu Cam Aksiyon Butonu */}
                    <div className="relative z-10 pt-0.5">
                      {isEquipped ? (
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() =>
                            handleUnequip(
                              item.category as "crown" | "frame" | "badge",
                              item.id
                            )
                          }
                          className="w-full rounded-xl border border-[#CCFF00]/40 bg-[#CCFF00]/14 hover:bg-[#CCFF00]/22 py-1.5 font-mono text-[10px] font-bold text-[#CCFF00] inline-flex items-center justify-center gap-1 transition"
                        >
                          <Check className="w-3 h-3" />
                          <span>Aktif · Çıkar</span>
                        </button>
                      ) : lockedAdmin ? (
                        <div className="w-full rounded-xl border border-white/8 bg-white/[0.03] py-1.5 text-center font-mono text-[10px] font-semibold text-zinc-500">
                          Kurucu Özel
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => handleItemAction(item.id)}
                          className="w-full rounded-xl bg-white/[0.06] hover:bg-white/[0.13] border border-white/15 py-1.5 font-mono text-[10.5px] font-semibold text-zinc-100 inline-flex items-center justify-center gap-1 transition tabular-nums"
                        >
                          <span>
                            {isAdmin
                              ? "Kuşan · Ücretsiz"
                              : isFreeForMe
                                ? "Kuşan"
                                : `${item.priceCoins} Coin`}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* BOOST KARTI */
            <div className="space-y-2.5">
              {visibleItems.map((item) => (
                <div
                  key={item.id}
                  className="relative rounded-3xl border border-white/12 bg-linear-to-br from-[#161914] via-[#13131A] to-[#0E0E13] p-5 flex flex-col items-center text-center gap-3 overflow-hidden"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 w-44 h-32 rounded-full bg-[#CCFF00]/15 blur-2xl"
                  />
                  <ShopItemVectorPreview item={item} user={currentUser} />
                  <div className="space-y-1 max-w-72">
                    <h3 className="text-sm font-extrabold text-white">{item.name}</h3>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busyId !== null}
                    onClick={() => handleItemAction(item.id)}
                    className="w-full max-w-56 rounded-2xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/18 py-2.5 font-mono text-xs font-bold text-zinc-100 transition inline-flex items-center justify-center gap-1.5"
                  >
                    <BadgeVectorIcon badgeId="boost" className="w-3.5 h-3.5 text-[#CCFF00]" />
                    <span>
                      {isAdmin
                        ? "Spotlight Başlat · Ücretsiz"
                        : `Spotlight Başlat · ${item.priceCoins} Coin`}
                    </span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
