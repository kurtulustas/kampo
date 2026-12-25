/* eslint-disable @next/next/no-img-element */
"use client";

import React, { startTransition, useEffect, useId, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { getShopItem, hasBadge, parseBadges, type ShopItem } from "@/lib/shop";
import type { CosmeticSubject } from "@/lib/types";
import { KampoLogo } from "./KampoLogo";

/**
 * Next.js 16 Cache Components uyumlu deterministik zaman kancası
 */
export function useNow(intervalMs = 30000): number | null {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    startTransition(() => {
      setNow(Date.now());
    });
    const timer = setInterval(() => {
      startTransition(() => {
        setNow(Date.now());
      });
    }, intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);

  return now;
}

export function isBoostActive(
  boostedUntil?: string | Date | null,
  nowMs?: number | null
): boolean {
  if (!boostedUntil || !nowMs) return false;
  const ts =
    typeof boostedUntil === "string" ? Date.parse(boostedUntil) : boostedUntil.getTime();
  return Number.isFinite(ts) && ts > nowMs;
}

export function hasPremiumPresence(user?: CosmeticSubject | null): boolean {
  if (!user) return false;
  return Boolean(
    user.isPremium ||
      user.role === "ADMIN" ||
      user.activeCrown ||
      user.activeFrame ||
      user.activeBadge
  );
}

export function getCardAuraClass(activeFrame?: string | null): string {
  if (!activeFrame) return "";
  if (activeFrame === "gold_spin") return "kampo-card-chrome";
  if (activeFrame === "fire_neon") return "kampo-card-volt";
  if (activeFrame === "cyber_aura") return "kampo-card-vhs";
  if (activeFrame === "prism_glass") return "kampo-card-prism";
  return "";
}

/**
 * Koleksiyonluk Çok Katmanlı & Parlak SVG Avatar Dekorasyonları (Discord Kalitesi)
 *
 * Koordinat Sistemi (0..100):
 * - Avatar fotoğraf dairesi merkezde cx=50, cy=50, r=36 (14..86 aralığı) içinde yer alır.
 * - `layer="back"` fotoğrafın ARKASINDA (z-0) kalarak 3B derinlik ve arka hale oluşturur.
 * - `layer="front"` fotoğrafın ÖNÜNDE (z-20) yer alır; yüzün ortasından (30..68) ASLA çizgi geçirmez,
 *   başın üstünü (-10..15) veya çene altı dış çemberini (78..96) sarar.
 */
export function AvatarOrnamentSvg({
  ornamentId,
  layer = "front",
  className = "",
}: {
  ornamentId: string;
  layer?: "back" | "front";
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");

  // 1. YÖRÜNGE (ORBIT — gold_crown): 3B Saran Turkuaz-Lime Halka + Dönen Kuyruklu Yıldız
  if (ornamentId === "gold_crown") {
    if (layer === "back") {
      return (
        <svg
          viewBox="0 0 100 100"
          fill="none"
          aria-hidden="true"
          className={`pointer-events-none select-none overflow-visible ${className}`}
        >
          <defs>
            <linearGradient id={`orb-b-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.85" />
              <stop offset="50%" stopColor="#818CF8" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#CCFF00" stopOpacity="0.85" />
            </linearGradient>
          </defs>
          {/* Başın arkasından geçen üst yörünge yayı */}
          <g
            transform="rotate(-22 50 50)"
            style={{ filter: "drop-shadow(0 0 6px rgba(56,189,248,0.65))" }}
          >
            <path
              d="M -2 50 A 52 20 0 0 1 102 50"
              stroke={`url(#orb-b-${uid})`}
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          </g>
        </svg>
      );
    }

    return (
      <svg
        viewBox="0 0 100 100"
        fill="none"
        aria-hidden="true"
        className={`pointer-events-none select-none overflow-visible ${className}`}
      >
        <defs>
          <linearGradient id={`orb-f-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="52%" stopColor="#E0F2FE" />
            <stop offset="100%" stopColor="#CCFF00" />
          </linearGradient>
          <linearGradient id={`orb-tail-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#CCFF00" stopOpacity="0.95" />
            <stop offset="60%" stopColor="#38BDF8" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Yüzü kesmeden çene altından geçen parlak ön 3B yörünge yayı */}
        <g
          transform="rotate(-22 50 54)"
          style={{ filter: "drop-shadow(0 0 8px rgba(56,189,248,0.8))" }}
        >
          <path
            d="M -2 54 A 52 21 0 0 0 102 54"
            stroke={`url(#orb-f-${uid})`}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M 8 59 A 46 18 0 0 0 92 59"
            stroke="#FFFFFF"
            strokeOpacity="0.7"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
        </g>

        {/* Avatar dış çevresinde (r=44) dönen parlak kuyruklu yıldız */}
        <g
          className="kampo-svg-orbit"
          style={{ filter: "drop-shadow(0 0 8px rgba(204,255,0,0.9))" }}
        >
          <path
            d="M 50 6 A 44 44 0 0 1 88 28"
            stroke={`url(#orb-tail-${uid})`}
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          <circle cx="50" cy="6" r="3.6" fill="#CCFF00" />
          <circle cx="50" cy="6" r="1.8" fill="#FFFFFF" />
          <path
            d="M50 -0.5L51.4 4.6L56.5 6L51.4 7.4L50 12.5L48.6 7.4L43.5 6L48.6 4.6Z"
            fill="#FFFFFF"
          />
        </g>

        {/* Sağ üst köşe parlak yıldız mücevheri */}
        <path
          d="M88 14L89.3 18.2L93.5 19.5L89.3 20.8L88 25L86.7 20.8L82.5 19.5L86.7 18.2Z"
          fill="#38BDF8"
          className="kampo-svg-twinkle"
          style={{ filter: "drop-shadow(0 0 6px #38BDF8)" }}
        />
      </svg>
    );
  }

  // 2. KIVILCIM HALKASI (SOLAR FLARE — flame_crown): Kehribar-Mercan Plazma Tacı & Kor Kristalleri
  if (ornamentId === "flame_crown") {
    if (layer === "back") {
      return (
        <svg
          viewBox="0 0 100 100"
          fill="none"
          aria-hidden="true"
          className={`pointer-events-none select-none overflow-visible ${className}`}
        >
          <circle
            cx="50"
            cy="46"
            r="42"
            stroke="#FB923C"
            strokeOpacity="0.28"
            strokeWidth="4"
            style={{ filter: "blur(4px)" }}
          />
        </svg>
      );
    }

    return (
      <svg
        viewBox="0 0 100 100"
        fill="none"
        aria-hidden="true"
        className={`pointer-events-none select-none overflow-visible ${className}`}
      >
        <defs>
          <linearGradient id={`flare-${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#F43F5E" />
            <stop offset="50%" stopColor="#FB923C" />
            <stop offset="100%" stopColor="#FDE047" />
          </linearGradient>
        </defs>

        <g
          className="kampo-svg-pulse"
          style={{ filter: "drop-shadow(0 0 9px rgba(251,146,60,0.85))" }}
        >
          {/* Üst dış çevreyi saran parlak plazma kemeri */}
          <path
            d="M 9 42 A 42 42 0 0 1 91 42"
            stroke={`url(#flare-${uid})`}
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          <path
            d="M 16 30 A 40 40 0 0 1 84 30"
            stroke="#FEF08A"
            strokeOpacity="0.85"
            strokeWidth="1.4"
            strokeLinecap="round"
          />

          {/* Sol ve sağ alev kanat uçları */}
          <path
            d="M7 46C4 37 7 26 14 19C11 28 11 36 13 43Z"
            fill={`url(#flare-${uid})`}
          />
          <path
            d="M93 46C96 37 93 26 86 19C89 28 89 36 87 43Z"
            fill={`url(#flare-${uid})`}
          />

          {/* Tepe güneş kristali */}
          <path
            d="M50 -3L53.2 4.4L61 6L53.2 7.8L50 15L46.8 7.8L39 6L46.8 4.4Z"
            fill="#FDE047"
          />
          <circle cx="50" cy="6" r="2.4" fill="#FFFFFF" />

          {/* Süzülen kor kıvılcımları */}
          <path
            d="M20 8L21.6 12.4L26 14L21.6 15.6L20 20L18.4 15.6L14 14L18.4 12.4Z"
            fill="#FB923C"
            className="kampo-svg-twinkle"
          />
          <path
            d="M80 8L81.6 12.4L86 14L81.6 15.6L80 20L78.4 15.6L74 14L78.4 12.4Z"
            fill="#FDE047"
            className="kampo-svg-twinkle-delayed"
          />
        </g>
      </svg>
    );
  }

  // 3. PRİZMA HALE (PRISM HALO — cyber_halo): Baş Üstü Parlak İridesan Çift Hale
  if (ornamentId === "cyber_halo") {
    if (layer === "back") return null;

    return (
      <svg
        viewBox="0 0 100 100"
        fill="none"
        aria-hidden="true"
        className={`pointer-events-none select-none overflow-visible ${className}`}
      >
        <defs>
          <linearGradient id={`prism-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#22D3EE" />
            <stop offset="50%" stopColor="#C084FC" />
            <stop offset="100%" stopColor="#F472B6" />
          </linearGradient>
        </defs>

        <g
          className="kampo-svg-float"
          style={{ filter: "drop-shadow(0 0 10px rgba(192,132,252,0.9))" }}
        >
          {/* Ana geniş holografik hale (başın üstünde y=4 konumunda) */}
          <ellipse
            cx="50"
            cy="4"
            rx="34"
            ry="7.5"
            stroke={`url(#prism-${uid})`}
            strokeWidth="3.8"
          />
          {/* İç beyaz-inci çekirdek halkası */}
          <ellipse
            cx="50"
            cy="4"
            rx="34"
            ry="7.5"
            stroke="#FFFFFF"
            strokeOpacity="0.82"
            strokeWidth="1.2"
          />
          {/* Alt ikincil yansıma halkası */}
          <ellipse
            cx="50"
            cy="8.5"
            rx="24"
            ry="4.2"
            stroke="#38BDF8"
            strokeOpacity="0.75"
            strokeWidth="1.5"
          />
          {/* Prizma ışık yıldızları */}
          <path
            d="M13 4L14.3 7.2L17.5 8.5L14.3 9.8L13 13L11.7 9.8L8.5 8.5L11.7 7.2Z"
            fill="#22D3EE"
            className="kampo-svg-twinkle"
          />
          <path
            d="M87 4L88.3 7.2L91.5 8.5L88.3 9.8L87 13L85.7 9.8L82.5 8.5L85.7 7.2Z"
            fill="#F472B6"
            className="kampo-svg-twinkle-delayed"
          />
        </g>
      </svg>
    );
  }

  // 4. GECE KUŞU (NOCTURNE — night_owl): Boyutlu Hilal ve Safir Takımyıldız Kemeri
  if (ornamentId === "night_owl") {
    if (layer === "back") return null;

    return (
      <svg
        viewBox="0 0 100 100"
        fill="none"
        aria-hidden="true"
        className={`pointer-events-none select-none overflow-visible ${className}`}
      >
        <defs>
          <linearGradient id={`moon-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FEF9C3" />
            <stop offset="55%" stopColor="#FDE68A" />
            <stop offset="100%" stopColor="#A5B4FC" />
          </linearGradient>
          <linearGradient id={`constel-${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#818CF8" stopOpacity="0.3" />
            <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#FDE68A" stopOpacity="0.9" />
          </linearGradient>
        </defs>

        <g
          className="kampo-svg-float"
          style={{ filter: "drop-shadow(0 0 8px rgba(129,140,248,0.85))" }}
        >
          {/* Dış takımyıldız bağ çizgisi (yüz dışından geçer) */}
          <path
            d="M 10 35 L 20 17 L 38 7 L 58 6"
            stroke={`url(#constel-${uid})`}
            strokeWidth="1.8"
            strokeDasharray="3.5 2.5"
            strokeLinecap="round"
          />

          {/* Takımyıldız yıldız düğümleri */}
          <circle cx="10" cy="35" r="2.3" fill="#818CF8" />
          <path
            d="M20 11.5L21.4 15.6L25.5 17L21.4 18.4L20 22.5L18.6 18.4L14.5 17L18.6 15.6Z"
            fill="#38BDF8"
            className="kampo-svg-twinkle"
          />
          <path
            d="M38 1.5L39.4 5.6L43.5 7L39.4 8.4L38 12.5L36.6 8.4L32.5 7L36.6 5.6Z"
            fill="#FEF08A"
            className="kampo-svg-twinkle-delayed"
          />
          <circle cx="58" cy="6" r="2.2" fill="#E0E7FF" />

          {/* Sağ üst omuzda parlak boyutlu hilal */}
          <path
            d="M83 8C76.8 10.2 73.6 17 75.8 23.2C78 29.4 84.8 32.6 91 30.4C87.8 34.6 82.1 36.5 76.6 34.6C69.3 32.1 65.5 24.1 68 16.8C70.3 10.3 76.7 6.5 83 8Z"
            fill={`url(#moon-${uid})`}
            stroke="#FFFFFF"
            strokeWidth="0.9"
          />
        </g>
      </svg>
    );
  }

  // 5. LO-FI FREKANS (AUDIO WAVE — vinyl_vibe): Neon Zümrüt-Turkuaz Stüdyo Kemeri & Spektrum
  if (ornamentId === "vinyl_vibe") {
    if (layer === "back") return null;

    return (
      <svg
        viewBox="0 0 100 100"
        fill="none"
        aria-hidden="true"
        className={`pointer-events-none select-none overflow-visible ${className}`}
      >
        <defs>
          <linearGradient id={`lofi-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#2DD4BF" />
            <stop offset="50%" stopColor="#CCFF00" />
            <stop offset="100%" stopColor="#38BDF8" />
          </linearGradient>
        </defs>

        <g style={{ filter: "drop-shadow(0 0 8px rgba(45,212,191,0.8))" }}>
          {/* Avatarın dışından geçen kulaklık kemeri */}
          <path
            d="M 8 46 A 42 42 0 0 1 92 46"
            stroke={`url(#lofi-${uid})`}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M 15 32 A 39 39 0 0 1 85 32"
            stroke="#FFFFFF"
            strokeOpacity="0.65"
            strokeWidth="1"
            strokeLinecap="round"
          />

          {/* Sol ekolayzer barları (x=0..10, fotoğrafın dışında) */}
          <rect
            x="0"
            y="43"
            width="3.2"
            height="14"
            rx="1.6"
            fill="#2DD4BF"
            className="kampo-svg-eq-1"
          />
          <rect
            x="4.8"
            y="39"
            width="3.4"
            height="22"
            rx="1.7"
            fill="#CCFF00"
            className="kampo-svg-eq-2"
          />
          <rect
            x="9.8"
            y="44"
            width="3"
            height="12"
            rx="1.5"
            fill="#FFFFFF"
            className="kampo-svg-eq-3"
          />

          {/* Sağ ekolayzer barları (x=87..100, fotoğrafın dışında) */}
          <rect
            x="87.2"
            y="44"
            width="3"
            height="12"
            rx="1.5"
            fill="#FFFFFF"
            className="kampo-svg-eq-2"
          />
          <rect
            x="91.8"
            y="39"
            width="3.4"
            height="22"
            rx="1.7"
            fill="#38BDF8"
            className="kampo-svg-eq-3"
          />
          <rect
            x="96.8"
            y="43"
            width="3.2"
            height="14"
            rx="1.6"
            fill="#CCFF00"
            className="kampo-svg-eq-1"
          />
        </g>
      </svg>
    );
  }

  // 6. KURUCU MÜHRÜ (FOUNDER APEX — founder_crown): Altın & Buz Elması Kraliyet Tacı
  if (ornamentId === "founder_crown") {
    if (layer === "back") {
      return (
        <svg
          viewBox="0 0 100 100"
          fill="none"
          aria-hidden="true"
          className={`pointer-events-none select-none overflow-visible ${className}`}
        >
          <ellipse
            cx="50"
            cy="6"
            rx="26"
            ry="10"
            fill="#FBBF24"
            fillOpacity="0.24"
            style={{ filter: "blur(6px)" }}
          />
        </svg>
      );
    }

    return (
      <svg
        viewBox="0 0 100 100"
        fill="none"
        aria-hidden="true"
        className={`pointer-events-none select-none overflow-visible ${className}`}
      >
        <defs>
          <linearGradient id={`apex-gold-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="50%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
          <linearGradient id={`apex-gem-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#E0F2FE" />
            <stop offset="50%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
        </defs>

        {/* Başın tam üzerinde (y=-8..13) süzülen çok yüzeyli kraliyet arması */}
        <g
          className="kampo-svg-float"
          style={{ filter: "drop-shadow(0 0 10px rgba(251,191,36,0.9))" }}
        >
          {/* Ana altın taç gövdesi */}
          <path
            d="M25 13L31 -1L42 7L50 -8L58 7L69 -1L75 13C60 9.5 40 9.5 25 13Z"
            fill={`url(#apex-gold-${uid})`}
            stroke="#FEF9C3"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Merkez buz elması kristali */}
          <path
            d="M50 -3.5L54.5 4L50 9.5L45.5 4L50 -3.5Z"
            fill={`url(#apex-gem-${uid})`}
            stroke="#FFFFFF"
            strokeWidth="0.8"
          />
          {/* Yan mücevher noktaları */}
          <circle cx="31" cy="-1.5" r="2" fill="#FEF08A" />
          <circle cx="69" cy="-1.5" r="2" fill="#FEF08A" />

          {/* Sol ve sağ süzülen kanat kristalleri */}
          <path
            d="M15 17L22 11L20 17.5L15 17Z"
            fill="#38BDF8"
            className="kampo-svg-twinkle"
          />
          <path
            d="M85 17L78 11L80 17.5L85 17Z"
            fill="#38BDF8"
            className="kampo-svg-twinkle-delayed"
          />
        </g>
      </svg>
    );
  }

  return null;
}

/**
 * Rozet İçi Minimal Vektör İkonları (Emoji içermez)
 */
export function BadgeVectorIcon({
  badgeId,
  className = "w-2.5 h-2.5",
}: {
  badgeId: string;
  className?: string;
}) {
  if (badgeId === "vip") {
    return (
      <svg viewBox="0 0 16 16" fill="currentColor" className={className}>
        <path d="M8 1L9.9 6.1L15 8L9.9 9.9L8 15L6.1 9.9L1 8L6.1 6.1L8 1Z" />
      </svg>
    );
  }
  if (badgeId === "icon") {
    return (
      <svg viewBox="0 0 16 16" fill="currentColor" className={className}>
        <path d="M9.5 1L3 9.2H7.8L6.5 15L13 6.8H8.2L9.5 1Z" />
      </svg>
    );
  }
  if (badgeId === "diamond") {
    return (
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        className={className}
      >
        <path d="M4.2 2.5H11.8L14.5 6.2L8 14L1.5 6.2L4.2 2.5Z" />
      </svg>
    );
  }
  if (badgeId === "night_badge") {
    return (
      <svg viewBox="0 0 16 16" fill="currentColor" className={className}>
        <path d="M10.8 2.1C7.9 2.7 6 5.5 6.6 8.4C7.1 10.8 9.2 12.5 11.7 12.6C10.5 13.6 8.9 14.1 7.2 13.8C3.8 13.2 1.6 9.9 2.2 6.5C2.7 3.8 5 1.8 7.7 1.5C8.8 1.4 9.9 1.6 10.8 2.1Z" />
      </svg>
    );
  }
  if (badgeId === "founder") {
    return (
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        className={className}
      >
        <path d="M8 1.5L13.5 8L8 14.5L2.5 8L8 1.5Z" />
        <circle cx="8" cy="8" r="1.8" fill="currentColor" />
      </svg>
    );
  }
  if (badgeId === "boost") {
    return (
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
      >
        <path d="M3.5 9.5L8 5L12.5 9.5" />
        <path d="M3.5 13.5L8 9L12.5 13.5" />
      </svg>
    );
  }
  return null;
}

/**
 * Mağaza vitrininde kullanıcının KENDİ avatarı üzerinde canlı kozmetik önizlemesi
 */
export function ShopItemVectorPreview({
  item,
  user,
}: {
  item: ShopItem;
  user?: CosmeticSubject | null;
}) {
  if (item.category === "crown") {
    const previewSubject: CosmeticSubject = {
      name: user?.name || "K",
      photos: user?.photos,
      activeCrown: item.id,
      activeFrame: null,
    };
    return <UserAvatarWithCosmetics user={previewSubject} size="md" />;
  }

  if (item.category === "frame") {
    const previewSubject: CosmeticSubject = {
      name: user?.name || "K",
      photos: user?.photos,
      activeCrown: null,
      activeFrame: item.id,
    };
    return <UserAvatarWithCosmetics user={previewSubject} size="md" />;
  }

  if (item.category === "badge") {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[9px] font-bold tracking-wider backdrop-blur-md ${item.previewClass}`}
      >
        <BadgeVectorIcon badgeId={item.id} className="w-3 h-3 shrink-0" />
        <span>{item.icon}</span>
      </span>
    );
  }

  return (
    <div className="w-11 h-11 rounded-2xl bg-[#CCFF00]/12 border border-[#CCFF00]/40 flex items-center justify-center text-[#CCFF00] shadow-[0_0_20px_rgba(204,255,0,0.2)]">
      <BadgeVectorIcon badgeId="boost" className="w-5 h-5" />
    </div>
  );
}

/**
 * VIP / Kozmetik sahibi kullanıcıların Keşfet ve Profil kartlarında süzülen hafif GPU ışık zerreleri
 */
const AMBIENT_POINTS = [
  { left: "14%", bottom: "26%", delay: "0s", color: "bg-[#38BDF8]" },
  { left: "30%", bottom: "18%", delay: "1.1s", color: "bg-[#FAFAFA]" },
  { left: "66%", bottom: "30%", delay: "0.6s", color: "bg-[#CCFF00]" },
  { left: "84%", bottom: "22%", delay: "1.8s", color: "bg-[#C084FC]" },
];

export function AmbientCardParticles({ active = true }: { active?: boolean }) {
  if (!active) return null;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden z-10"
    >
      {AMBIENT_POINTS.map((pt, i) => (
        <span
          key={i}
          style={{
            left: pt.left,
            bottom: pt.bottom,
            animationDelay: pt.delay,
          }}
          className={`kampo-particle absolute w-1 h-1 rounded-full ${pt.color}`}
        />
      ))}
    </div>
  );
}

type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl";

const SIZE_CONFIG: Record<
  AvatarSize,
  {
    box: string;
    ornamentInset: string;
    text: string;
    logoSize: number;
    dot: string;
  }
> = {
  xs: {
    box: "w-7 h-7",
    ornamentInset: "-inset-[5px]",
    text: "text-[11px]",
    logoSize: 26,
    dot: "w-2 h-2",
  },
  sm: {
    box: "w-10 h-10",
    ornamentInset: "-inset-[7px]",
    text: "text-xs",
    logoSize: 38,
    dot: "w-2.5 h-2.5",
  },
  md: {
    box: "w-12 h-12",
    ornamentInset: "-inset-[9px]",
    text: "text-sm",
    logoSize: 46,
    dot: "w-2.5 h-2.5",
  },
  lg: {
    box: "w-16 h-16",
    ornamentInset: "-inset-[12px]",
    text: "text-lg",
    logoSize: 60,
    dot: "w-3 h-3",
  },
  xl: {
    box: "w-[92px] h-[92px]",
    ornamentInset: "-inset-[17px]",
    text: "text-2xl",
    logoSize: 88,
    dot: "w-3.5 h-3.5",
  },
};

export function UserAvatarWithCosmetics({
  user,
  size = "md",
  imageOverride,
  showOnline = false,
  showBoostBadge = false,
  nowMs,
  useLogoFallback = false,
  className = "",
}: {
  user?: CosmeticSubject | null;
  size?: AvatarSize;
  imageOverride?: string | null;
  showOnline?: boolean;
  showBoostBadge?: boolean;
  nowMs?: number | null;
  useLogoFallback?: boolean;
  className?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  const photoUrl = imageOverride ?? user?.photos?.[0] ?? null;
  const crownItem = getShopItem(user?.activeCrown);
  const frameItem = getShopItem(user?.activeFrame);
  const boosted = showBoostBadge && isBoostActive(user?.boostedUntil, nowMs);
  const cfg = SIZE_CONFIG[size];
  const initial = (user?.name?.trim()?.[0] || "K").toUpperCase();

  const showImg = Boolean(
    photoUrl && !imgFailed && !photoUrl.startsWith("data:image/svg+xml")
  );

  return (
    <div className={`relative inline-flex shrink-0 overflow-visible ${className}`}>
      {/* Arka 3B Yörünge / Aura Katmanı (fotoğrafın arkasında kalır) */}
      {crownItem && (
        <AvatarOrnamentSvg
          ornamentId={crownItem.id}
          layer="back"
          className={`absolute ${cfg.ornamentInset} z-0`}
        />
      )}

      {/* Merkez Avatar Fotoğrafı & Animasyonlu Çerçeve */}
      <div
        className={`relative z-10 ${cfg.box} rounded-full overflow-hidden bg-linear-to-b from-[#202028] to-[#121216] flex items-center justify-center font-bold text-[#FAFAFA] ${
          frameItem
            ? frameItem.previewClass
            : user?.isPremium || user?.role === "ADMIN"
              ? "ring-1.5 ring-white/30 shadow-[0_0_16px_rgba(255,255,255,0.1)]"
              : "ring-1 ring-white/14"
        }`}
      >
        {showImg && photoUrl ? (
          <img
            src={photoUrl}
            alt={user?.name || "Öğrenci"}
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : useLogoFallback ? (
          <KampoLogo size={cfg.logoSize} />
        ) : (
          <span className={`font-mono ${cfg.text} text-zinc-300`}>{initial}</span>
        )}
      </div>

      {/* Ön Parlak SVG Dekorasyon Katmanı (yüzü kesmeden çevreyi/tepeyi sarar) */}
      {crownItem && (
        <AvatarOrnamentSvg
          ornamentId={crownItem.id}
          layer="front"
          className={`absolute ${cfg.ornamentInset} z-20`}
        />
      )}

      {showOnline && (
        <span
          className={`absolute bottom-0 right-0 z-30 ${cfg.dot} rounded-full bg-emerald-400 ring-2 ring-[#09090B]`}
        />
      )}

      {boosted && (
        <span
          title="Spotlight Boost Aktif"
          className="absolute -bottom-1 -left-1 z-30 rounded-full bg-[#121216] border border-[#CCFF00]/60 p-0.5 text-[#CCFF00] shadow-md"
        >
          <BadgeVectorIcon badgeId="boost" className="w-2.5 h-2.5" />
        </span>
      )}
    </div>
  );
}

export function UserBadges({
  user,
  size = "sm",
  showBoostPill = false,
  centered = false,
  nowMs,
}: {
  user?: CosmeticSubject | null;
  size?: "xs" | "sm";
  showBoostPill?: boolean;
  centered?: boolean;
  nowMs?: number | null;
}) {
  if (!user) return null;

  const equippedBadges = parseBadges(user.activeBadge);
  const isAdmin = user.role === "ADMIN";
  const isVip = Boolean(user.isPremium);
  const hasVipBadgeEquipped = hasBadge(user.activeBadge, "vip");
  const boosted = showBoostPill && isBoostActive(user.boostedUntil, nowMs);

  if (equippedBadges.length === 0 && !isAdmin && !isVip && !boosted) {
    return null;
  }

  const textCls =
    size === "xs"
      ? "text-[8.5px] px-1.5 py-[2px]"
      : "text-[9.5px] px-2 py-[2.5px]";

  return (
    <span
      className={`inline-flex items-center gap-1 flex-wrap ${
        centered ? "justify-center" : ""
      }`}
    >
      {boosted && (
        <span
          className={`inline-flex items-center gap-0.5 rounded-full bg-[#CCFF00]/14 border border-[#CCFF00]/45 text-[#CCFF00] font-mono font-bold tracking-[0.06em] ${textCls}`}
        >
          <BadgeVectorIcon badgeId="boost" className="w-2.5 h-2.5" />
          <span>BOOST</span>
        </span>
      )}

      {equippedBadges.map((badge) => (
        <span
          key={badge.id}
          title={badge.name}
          className={`inline-flex items-center gap-1 rounded-full font-mono font-bold tracking-[0.06em] backdrop-blur-md ${textCls} ${badge.previewClass}`}
        >
          <BadgeVectorIcon badgeId={badge.id} className="w-2.5 h-2.5 shrink-0" />
          <span>{badge.icon}</span>
        </span>
      ))}

      {isVip && !hasVipBadgeEquipped && !isAdmin && (
        <span
          className={`inline-flex items-center gap-1 rounded-full bg-amber-400/14 border border-amber-300/45 text-amber-200 font-mono font-bold tracking-[0.06em] ${textCls}`}
        >
          <BadgeVectorIcon badgeId="vip" className="w-2.5 h-2.5 shrink-0" />
          <span>VIP</span>
        </span>
      )}

      {isAdmin && (
        <span
          className={`inline-flex items-center gap-0.5 rounded-full bg-sky-400/12 border border-sky-300/40 text-sky-300 font-mono font-bold tracking-[0.06em] ${textCls}`}
        >
          <ShieldCheck className="w-2.5 h-2.5 shrink-0" />
          <span>ADMIN</span>
        </span>
      )}
    </span>
  );
}
