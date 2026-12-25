/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Flag,
  Heart,
  MapPin,
  RefreshCw,
  RotateCcw,
  Share2,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { INTENT_META, type CampusProfile, type IntentMode, type KampoUser } from "@/lib/types";
import { KampoLogo } from "./KampoLogo";
import {
  AmbientCardParticles,
  BadgeVectorIcon,
  UserAvatarWithCosmetics,
  UserBadges,
  getCardAuraClass,
  hasPremiumPresence,
  isBoostActive,
} from "./UserAvatarWithCosmetics";

export function DiscoverTab({
  currentUser,
  profiles,
  loading,
  intentFilter,
  likesCount,
  nowMs,
  onFilterChange,
  onRefresh,
  onSwipe,
  onRewindSwipe,
  onOpenLikes,
  onOpenShop,
  onShareInvite,
  onReportUser,
  onRequireLogin,
}: {
  currentUser: KampoUser | null;
  profiles: CampusProfile[];
  loading: boolean;
  intentFilter: IntentMode | "ALL";
  likesCount: number;
  nowMs: number | null;
  onFilterChange: (mode: IntentMode | "ALL") => void;
  onRefresh: () => void;
  onSwipe: (profile: CampusProfile, direction: "LEFT" | "RIGHT" | "SUPER") => void;
  onRewindSwipe: (profile: CampusProfile) => void;
  onOpenLikes: () => void;
  onOpenShop: () => void;
  onShareInvite: () => void;
  onReportUser: (profile: CampusProfile) => void;
  onRequireLogin: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [slideIndex, setSlideIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [history, setHistory] = useState<number[]>([]);
  const [sparkCount, setSparkCount] = useState(3);

  const [drag, setDrag] = useState({ x: 0, y: 0, tiltSign: 1 });
  const [isDragging, setIsDragging] = useState(false);
  const [flyOut, setFlyOut] = useState<"left" | "right" | "up" | null>(null);

  const pointerRef = useRef<{
    id: number;
    startX: number;
    startY: number;
    startTime: number;
    lastX: number;
    lastY: number;
    lastTime: number;
    vx: number;
    vy: number;
    tiltSign: number;
    rect: DOMRect;
  } | null>(null);

  const current = profiles[index];
  const nextCard = profiles[index + 1];
  const isUnlimitedSparks = Boolean(currentUser?.role === "ADMIN" || currentUser?.isPremium);

  const triggerSwipe = useCallback(
    (direction: "left" | "right" | "up") => {
      if (!current || flyOut) return;

      if (!currentUser) {
        onRequireLogin();
        return;
      }

      if (direction === "up" && !isUnlimitedSparks) {
        if (sparkCount <= 0) return;
        setSparkCount((s) => s - 1);
      }

      setDetailsOpen(false);
      setIsDragging(false);
      setFlyOut(direction);

      const actedProfile = current;
      const actedIndex = index;
      const dbDir = direction === "right" ? "RIGHT" : direction === "up" ? "SUPER" : "LEFT";

      onSwipe(actedProfile, dbDir);

      setTimeout(() => {
        setHistory((prev) => [...prev, actedIndex]);
        setIndex((prev) => prev + 1);
        setSlideIndex(0);
        setFlyOut(null);
        setDrag({ x: 0, y: 0, tiltSign: 1 });
      }, 240);
    },
    [current, flyOut, currentUser, isUnlimitedSparks, sparkCount, index, onSwipe, onRequireLogin]
  );

  useEffect(() => {
    if (detailsOpen || !current) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "ArrowRight") triggerSwipe("right");
      if (e.key === "ArrowLeft") triggerSwipe("left");
      if (e.key === "ArrowUp") triggerSwipe("up");
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [detailsOpen, current, triggerSwipe]);

  function handleRewind() {
    if (history.length === 0 || flyOut) return;
    const lastIdx = history[history.length - 1];
    const rewoundProfile = profiles[lastIdx];
    setHistory((prev) => prev.slice(0, -1));
    setIndex(lastIdx);
    setSlideIndex(0);
    setDetailsOpen(false);
    if (rewoundProfile) {
      onRewindSwipe(rewoundProfile);
    }
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (detailsOpen || flyOut || !current) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if ((e.target as HTMLElement).closest("button")) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const relY = (e.clientY - rect.top) / rect.height;
    const tiltSign = relY > 0.58 ? -0.6 : 1;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Yoksay
    }

    const now = e.timeStamp;
    pointerRef.current = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: now,
      lastX: e.clientX,
      lastY: e.clientY,
      lastTime: now,
      vx: 0,
      vy: 0,
      tiltSign,
      rect,
    };
    setIsDragging(true);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const p = pointerRef.current;
    if (!isDragging || !p || p.id !== e.pointerId) return;

    const now = e.timeStamp;
    const dt = Math.max(now - p.lastTime, 1);
    const instVx = (e.clientX - p.lastX) / dt;
    const instVy = (e.clientY - p.lastY) / dt;

    p.vx = p.vx * 0.45 + instVx * 0.55;
    p.vy = p.vy * 0.45 + instVy * 0.55;
    p.lastX = e.clientX;
    p.lastY = e.clientY;
    p.lastTime = now;

    const dx = e.clientX - p.startX;
    const dy = e.clientY - p.startY;
    const dampedY = dy > 0 ? dy * 0.26 : dy * 0.65;
    setDrag({ x: dx, y: dampedY, tiltSign: p.tiltSign });
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    const p = pointerRef.current;
    if (!isDragging || !p || p.id !== e.pointerId) return;

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Yoksay
    }

    const dx = e.clientX - p.startX;
    const dy = e.clientY - p.startY;
    const elapsed = e.timeStamp - p.startTime;
    const distance = Math.hypot(dx, dy);

    setIsDragging(false);
    pointerRef.current = null;

    // Kısa dokunuş -> üst bölgede fotoğraf slaytı, alt bölgede editoryal detay çekmecesi
    if (distance < 10 && elapsed < 260 && current) {
      const relX = (e.clientX - p.rect.left) / p.rect.width;
      const relY = (e.clientY - p.rect.top) / p.rect.height;
      setDrag({ x: 0, y: 0, tiltSign: 1 });
      if (relY < 0.76 && current.slides.length > 1) {
        if (relX < 0.44) {
          setSlideIndex((prev) => (prev > 0 ? prev - 1 : current.slides.length - 1));
        } else {
          setSlideIndex((prev) => (prev < current.slides.length - 1 ? prev + 1 : 0));
        }
      } else {
        setDetailsOpen(true);
      }
      return;
    }

    const canSuper = isUnlimitedSparks || sparkCount > 0;
    const swipedRight = dx > 100 || (p.vx > 0.46 && dx > 35);
    const swipedLeft = dx < -100 || (p.vx < -0.46 && dx < -35);
    const swipedUp =
      canSuper && (dy < -110 || (p.vy < -0.52 && dy < -48)) && Math.abs(dx) < 85;

    if (swipedRight) {
      triggerSwipe("right");
    } else if (swipedLeft) {
      triggerSwipe("left");
    } else if (swipedUp) {
      triggerSwipe("up");
    } else {
      setDrag({ x: 0, y: 0, tiltSign: 1 });
    }
  }

  const canSuper = isUnlimitedSparks || sparkCount > 0;
  const rightProgress = Math.min(Math.max((drag.x - 16) / 92, 0), 1);
  const leftProgress = Math.min(Math.max((-drag.x - 16) / 92, 0), 1);
  const upProgress =
    canSuper && Math.abs(drag.x) < 75 ? Math.min(Math.max((-drag.y - 22) / 88, 0), 1) : 0;
  const anyProgress = Math.max(rightProgress, leftProgress, upProgress);

  const activeSlide = current?.slides[slideIndex] || current?.slides[0];
  const currentBoosted = isBoostActive(current?.boostedUntil, nowMs);
  const cardAuraClass = getCardAuraClass(current?.activeFrame);
  const premiumLook = hasPremiumPresence(current);
  const myInterestSet = new Set(currentUser?.interests || []);

  const cardTransform =
    flyOut === "right"
      ? "translate3d(520px, 32px, 0) rotate(20deg)"
      : flyOut === "left"
        ? "translate3d(-520px, 32px, 0) rotate(-20deg)"
        : flyOut === "up"
          ? "translate3d(0px, -580px, 0) scale(0.9)"
          : `translate3d(${drag.x}px, ${drag.y}px, 0) rotate(${drag.x * 0.048 * drag.tiltSign}deg)`;

  const cardTransition = isDragging
    ? "none"
    : flyOut
      ? "transform 0.24s cubic-bezier(0.22, 0.61, 0.36, 1), opacity 0.22s ease"
      : "transform 0.38s cubic-bezier(0.22, 1.25, 0.36, 1)";

  return (
    <div className="flex-1 px-3.5 pt-2.5 pb-2.5 flex flex-col justify-between gap-2.5 overflow-hidden animate-tab-fade">
      {/* Editoryal Filtre Çubuğu & Beğeni Göstergesi */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {(["ALL", "DATING", "STUDY_COFFEE", "EVENT_BUDDY"] as const).map((mode) => {
            const active = intentFilter === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setDetailsOpen(false);
                  onFilterChange(mode);
                }}
                className={`px-3 py-1.5 rounded-full text-[11px] font-semibold tracking-tight whitespace-nowrap transition-all inline-flex items-center gap-1.5 ${
                  active
                    ? "bg-white/[0.11] text-white border border-white/22 shadow-sm"
                    : "bg-[#121216] text-zinc-400 border border-white/[0.08] hover:text-zinc-100"
                }`}
              >
                {active && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#CCFF00] shadow-[0_0_6px_#CCFF00]" />
                )}
                {mode === "ALL" ? (
                  "Tümü"
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <span className="font-mono text-[9px] text-zinc-500">
                      {INTENT_META[mode].code}
                    </span>
                    <span>{INTENT_META[mode].short}</span>
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {likesCount > 0 && (
          <button
            type="button"
            onClick={onOpenLikes}
            className="shrink-0 inline-flex items-center gap-1 rounded-full border border-[#38BDF8]/45 bg-[#38BDF8]/12 px-2.5 py-1 text-[10px] font-mono font-bold text-[#38BDF8] hover:bg-[#38BDF8]/20 transition tabular-nums"
          >
            <BadgeVectorIcon badgeId="vip" className="w-2.5 h-2.5" />
            <span>+{likesCount}</span>
          </button>
        )}
      </div>

      {/* PHOTO-FIRST DERGİ KAPAĞI KART YIĞINI */}
      <div className="relative flex-1 min-h-0">
        {loading ? (
          <div className="h-full rounded-[28px] border border-white/10 bg-[#111114] p-4 flex flex-col justify-between overflow-hidden">
            <div className="animate-pulse flex justify-between">
              <div className="h-6 w-28 rounded-full bg-white/8" />
              <div className="h-6 w-20 rounded-full bg-[#CCFF00]/15" />
            </div>

            <div className="flex flex-col items-center justify-center gap-3 my-auto">
              <div className="animate-pulse">
                <KampoLogo size={44} />
              </div>
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A1A1AA]">
                KAMPÜS AKIŞI HAZIRLANIYOR...
              </span>
            </div>

            <div className="animate-pulse space-y-2.5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-white/10" />
                <div className="space-y-1.5 flex-1">
                  <div className="h-6 w-40 rounded-lg bg-white/12" />
                  <div className="h-3 w-28 rounded bg-white/8" />
                </div>
              </div>
            </div>
          </div>
        ) : current ? (
          <>
            {/* Alt Kart */}
            {nextCard && (
              <div
                className="absolute inset-0 rounded-[28px] overflow-hidden border border-white/8 bg-[#111114] pointer-events-none"
                style={{
                  transform: `scale(${0.94 + anyProgress * 0.06}) translate3d(0, ${
                    12 - anyProgress * 12
                  }px, 0)`,
                  opacity: 0.45 + anyProgress * 0.52,
                  transition: isDragging
                    ? "none"
                    : "transform 0.32s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.26s ease",
                }}
              >
                {!nextCard.slides[0]?.isPlaceholder &&
                !failedImages[`next-${nextCard.id}`] ? (
                  <img
                    src={nextCard.slides[0].image}
                    alt={nextCard.name}
                    onError={() =>
                      setFailedImages((prev) => ({
                        ...prev,
                        [`next-${nextCard.id}`]: true,
                      }))
                    }
                    className="w-full h-full object-cover opacity-75"
                  />
                ) : (
                  <div
                    className={`w-full h-full bg-linear-to-b ${
                      nextCard.slides[0]?.fallbackGradient || "from-[#18181B] to-[#09090B]"
                    } flex items-center justify-center`}
                  >
                    <span className="font-mono text-7xl font-black text-white/10">
                      {nextCard.name[0]}
                    </span>
                  </div>
                )}
                <div className="absolute inset-0 bg-linear-to-t from-[#09090B] via-black/30 to-transparent" />
              </div>
            )}

            {/* Aktif Photo-First Kart */}
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              style={{
                transform: cardTransform,
                transition: cardTransition,
                opacity: flyOut ? 0 : 1,
                touchAction: "none",
                willChange: "transform",
              }}
              className={`absolute inset-0 rounded-[28px] overflow-hidden border border-white/12 bg-[#111114] shadow-[0_24px_64px_rgba(0,0,0,0.85)] select-none cursor-grab active:cursor-grabbing ${cardAuraClass}`}
            >
              {/* Tam Ekran Fotoğraf veya Editoryal Monogram */}
              {activeSlide &&
              !activeSlide.isPlaceholder &&
              !failedImages[`${current.id}-${slideIndex}`] ? (
                <img
                  src={activeSlide.image}
                  alt={current.name}
                  draggable={false}
                  onError={() =>
                    setFailedImages((prev) => ({
                      ...prev,
                      [`${current.id}-${slideIndex}`]: true,
                    }))
                  }
                  className="w-full h-full object-cover pointer-events-none"
                />
              ) : (
                <div
                  className={`w-full h-full bg-linear-to-b ${
                    activeSlide?.fallbackGradient || "from-[#18181B] via-[#111114] to-[#09090B]"
                  } flex flex-col items-center justify-center gap-3.5 pointer-events-none pb-16`}
                >
                  <UserAvatarWithCosmetics user={current} size="xl" nowMs={nowMs} />
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#A1A1AA]">
                    {current.university} {"//"} DOĞRULANMIŞ PROFİL
                  </span>
                </div>
              )}

              {/* VIP / Kozmetik Atmosferik Işık Parçacıkları */}
              <AmbientCardParticles active={premiumLook} />

              {/* Yönlü Sürükleme Işık Katmanları */}
              {rightProgress > 0 && (
                <div
                  style={{ opacity: rightProgress * 0.42 }}
                  className="pointer-events-none absolute inset-0 z-10 bg-linear-to-tr from-[#CCFF00]/75 via-[#CCFF00]/20 to-transparent"
                />
              )}
              {leftProgress > 0 && (
                <div
                  style={{ opacity: leftProgress * 0.58 }}
                  className="pointer-events-none absolute inset-0 z-10 bg-linear-to-tl from-[#09090B] via-[#18181B]/75 to-transparent"
                />
              )}
              {upProgress > 0 && (
                <div
                  style={{ opacity: upProgress * 0.48 }}
                  className="pointer-events-none absolute inset-0 z-10 bg-linear-to-t from-[#38BDF8]/80 via-[#38BDF8]/25 to-transparent"
                />
              )}

              {/* Minimal Üst Gösterge Çubukları & Mikro Etiketler */}
              <div className="absolute inset-x-0 top-0 z-20 p-3.5 bg-linear-to-b from-black/75 via-black/25 to-transparent space-y-2.5 pointer-events-none">
                {current.slides.length > 1 && (
                  <div className="flex gap-1">
                    {current.slides.map((_, i) => (
                      <div
                        key={i}
                        className="h-[2.5px] flex-1 rounded-full bg-white/22 overflow-hidden"
                      >
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            i === slideIndex
                              ? "w-full bg-[#CCFF00]"
                              : i < slideIndex
                                ? "w-full bg-white/85"
                                : "w-0"
                          }`}
                        />
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#09090B]/65 backdrop-blur-md border border-white/12 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#FAFAFA]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#CCFF00]" />
                      {current.university} {"//"} {INTENT_META[current.intent].short}
                    </span>

                    {currentBoosted && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#CCFF00] px-2 py-1 font-mono text-[9px] font-black tracking-wider text-[#09090B]">
                        <BadgeVectorIcon badgeId="boost" className="w-2.5 h-2.5" />
                        SPOTLIGHT
                      </span>
                    )}
                  </div>

                  <span className="shrink-0 rounded-full bg-[#09090B]/75 backdrop-blur-md border border-white/16 px-2.5 py-1 font-mono text-[10px] font-bold text-zinc-100 tabular-nums">
                    <span className="text-[#CCFF00]">{current.matchScore}%</span> UYUM
                  </span>
                </div>
              </div>

              {/* Kaydırma Editoryal Damgaları */}
              {rightProgress > 0.06 && (
                <div
                  style={{
                    opacity: rightProgress,
                    transform: `rotate(-10deg) scale(${0.86 + rightProgress * 0.18})`,
                  }}
                  className="pointer-events-none absolute top-20 left-5 z-30 rounded-xl border-2 border-[#CCFF00] bg-[#09090B]/80 backdrop-blur-md px-4 py-1 font-mono text-base font-black tracking-[0.22em] text-[#CCFF00] shadow-[0_0_24px_rgba(204,255,0,0.35)]"
                >
                  BEĞEN
                </div>
              )}
              {leftProgress > 0.06 && (
                <div
                  style={{
                    opacity: leftProgress,
                    transform: `rotate(10deg) scale(${0.86 + leftProgress * 0.18})`,
                  }}
                  className="pointer-events-none absolute top-20 right-5 z-30 rounded-xl border-2 border-white/70 bg-[#09090B]/80 backdrop-blur-md px-4 py-1 font-mono text-base font-black tracking-[0.22em] text-[#FAFAFA]"
                >
                  GEÇ
                </div>
              )}
              {upProgress > 0.08 && (
                <div
                  style={{
                    opacity: upProgress,
                    transform: `scale(${0.86 + upProgress * 0.18})`,
                  }}
                  className="pointer-events-none absolute bottom-36 left-1/2 -translate-x-1/2 z-30 rounded-xl border-2 border-[#38BDF8] bg-[#09090B]/85 backdrop-blur-md px-4 py-1 font-mono text-xs font-black tracking-[0.2em] text-[#38BDF8] whitespace-nowrap shadow-[0_0_28px_rgba(56,189,248,0.45)]"
                >
                  SÜPER KIVILCIM
                </div>
              )}

              {/* Minimal Alt Dergi Kapağı Katmanı (Maksimum Fotoğraf Alanı) */}
              <div className="absolute inset-x-0 bottom-0 z-20 px-4 pb-4 pt-28 bg-linear-to-t from-[#09090B] via-[#09090B]/84 to-transparent">
                <div className="flex items-end justify-between gap-3">
                  <div className="pointer-events-none min-w-0 flex-1 space-y-2">
                    <div className="flex items-center gap-3.5 pl-1">
                      <UserAvatarWithCosmetics
                        user={current}
                        size="sm"
                        imageOverride={current.slides[0]?.image}
                        showBoostBadge
                        nowMs={nowMs}
                      />
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2">
                          <h2
                            className={`text-[26px] font-black leading-none tracking-[-0.03em] truncate ${
                              premiumLook ? "kampo-name-shimmer" : "text-[#FAFAFA]"
                            }`}
                          >
                            {current.name}
                          </h2>
                          <span className="font-mono text-lg font-medium text-zinc-400 tabular-nums">
                            {current.age}
                          </span>
                        </div>
                        <p className="font-mono text-[11px] text-zinc-400 truncate mt-1">
                          {current.department}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                      <UserBadges user={current} size="xs" nowMs={nowMs} />
                      {current.commonInterests.slice(0, 2).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-white/[0.07] backdrop-blur-md border border-white/10 px-2 py-0.5 text-[10px] font-medium text-[#E4E4E7]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDetailsOpen(true);
                    }}
                    aria-label="Profil detaylarını aç"
                    className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#18181B]/90 backdrop-blur-md border border-white/15 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-wider text-[#FAFAFA] hover:border-[#CCFF00]/60 hover:text-[#CCFF00] transition active:scale-95"
                  >
                    <span>DETAY</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Aşağıdan Kayarak Açılan Editoryal Detay Çekmecesi (Slide-Up Bottom Sheet) */}
              {detailsOpen && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute inset-x-0 bottom-0 z-30 max-h-[86%] rounded-t-[28px] bg-[#111114]/98 backdrop-blur-2xl border-t border-white/14 p-5 overflow-y-auto space-y-4 animate-drawer"
                >
                  <div className="w-10 h-1 rounded-full bg-white/15 mx-auto -mt-1 mb-1" />

                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <UserAvatarWithCosmetics
                        user={current}
                        size="lg"
                        imageOverride={current.slides[0]?.image}
                        showBoostBadge
                        nowMs={nowMs}
                      />
                      <div className="min-w-0 space-y-1">
                        <h3
                          className={`text-xl font-black tracking-tight leading-tight ${
                            premiumLook ? "kampo-name-shimmer" : "text-[#FAFAFA]"
                          }`}
                        >
                          {current.name}, {current.age}
                        </h3>
                        <p className="text-xs text-[#A1A1AA] truncate">
                          {current.faculty} • {current.department}
                        </p>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <UserBadges
                            user={current}
                            size="xs"
                            showBoostPill
                            nowMs={nowMs}
                          />
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#71717A]">
                            <MapPin className="w-3 h-3 text-[#CCFF00]" />
                            {current.distance}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setDetailsOpen(false)}
                      className="shrink-0 w-8 h-8 rounded-full bg-[#18181B] border border-white/10 hover:border-white/25 flex items-center justify-center text-[#FAFAFA] transition"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Uyum Metresi */}
                  <div className="rounded-2xl bg-[#18181B] border border-white/10 p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#A1A1AA]">
                        KAMPÜS FREKANS UYUMU
                      </span>
                      <span className="font-mono text-xs font-black text-[#CCFF00] tabular-nums">
                        {current.matchScore}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/8 overflow-hidden">
                      <div
                        style={{ width: `${current.matchScore}%` }}
                        className="h-full rounded-full bg-linear-to-r from-[#CCFF00] to-[#38BDF8]"
                      />
                    </div>
                    <p className="text-[11px] text-[#A1A1AA]">
                      Mod:{" "}
                      <span className="text-[#FAFAFA] font-semibold">
                        {INTENT_META[current.intent].label}
                      </span>
                    </p>
                  </div>

                  {/* Bio */}
                  <div className="space-y-1">
                    <div className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#71717A]">
                      HAKKINDA
                    </div>
                    <p className="text-xs text-[#E4E4E7] leading-relaxed">{current.bio}</p>
                  </div>

                  {/* Buz Kırıcı */}
                  <div className="rounded-2xl border border-[#CCFF00]/25 bg-[#CCFF00]/[0.05] p-3.5 space-y-1">
                    <div className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#CCFF00]">
                      {current.promptQuestion}
                    </div>
                    <p className="text-xs text-[#FAFAFA] font-medium leading-relaxed">
                      &ldquo;{current.promptAnswer}&rdquo;
                    </p>
                  </div>

                  {/* İlgi Alanları */}
                  {current.interests.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#71717A]">
                        İLGİ ALANLARI
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {current.interests.map((tag) => {
                          const shared = myInterestSet.has(tag);
                          return (
                            <span
                              key={tag}
                              className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                                shared
                                  ? "bg-[#CCFF00]/15 border border-[#CCFF00]/50 text-[#CCFF00]"
                                  : "bg-[#18181B] border border-white/10 text-[#A1A1AA]"
                              }`}
                            >
                              {tag}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {currentUser && (
                    <div className="pt-2 border-t border-white/8 flex justify-end">
                      <button
                        type="button"
                        onClick={() => onReportUser(current)}
                        className="inline-flex items-center gap-1.5 text-[11px] text-[#71717A] hover:text-rose-400 transition"
                      >
                        <Flag className="w-3.5 h-3.5" />
                        <span>Profili bildir</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        ) : (
          /* Editoryal Boş Durum */
          <div className="h-full rounded-[28px] border border-white/10 bg-[#111114] p-6 flex flex-col items-center justify-center text-center space-y-5">
            <div className="relative">
              <div className="absolute -inset-4 rounded-full bg-[#CCFF00]/12 blur-2xl" />
              <KampoLogo size={54} />
            </div>

            <div className="space-y-1.5 max-w-68">
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#CCFF00]">
                AKIŞ TAMAMLANDI
              </span>
              <h3 className="text-lg font-black tracking-tight text-[#FAFAFA]">
                Kampüste şimdilik herkesi gördün
              </h3>
              <p className="text-xs text-[#A1A1AA] leading-relaxed">
                {intentFilter !== "ALL"
                  ? `"${INTENT_META[intentFilter].label}" filtresindeki profilleri tamamladın. Tüm kampüsü görmek için filtreyi sıfırlayabilirsin.`
                  : "Yeni .edu.tr öğrencileri katıldıkça burada belirecek. Spotlight Boost ile yeni gelenlerin akışında ilk sırada yer alabilirsin."}
              </p>
            </div>

            <div className="flex flex-col w-full max-w-64 gap-2">
              {intentFilter !== "ALL" ? (
                <button
                  type="button"
                  onClick={() => onFilterChange("ALL")}
                  className="w-full rounded-2xl bg-[#CCFF00] py-3 text-xs font-black text-[#09090B] hover:brightness-105 transition"
                >
                  Tüm Kampüs Modlarını Göster
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onRefresh}
                  className="w-full rounded-2xl bg-[#CCFF00] py-3 text-xs font-black text-[#09090B] hover:brightness-105 transition inline-flex items-center justify-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Kampüsü Yenile</span>
                </button>
              )}

              {currentUser && (
                <>
                  <button
                    type="button"
                    onClick={onShareInvite}
                    className="w-full rounded-2xl border border-white/14 bg-white/[0.06] hover:bg-white/[0.12] py-2.5 text-xs font-bold text-zinc-100 transition inline-flex items-center justify-center gap-1.5"
                  >
                    <Share2 className="w-3.5 h-3.5 text-[#CCFF00]" />
                    <span>Kampüse Davet Et · +50 Coin</span>
                  </button>

                  <button
                    type="button"
                    onClick={onOpenShop}
                    className="w-full rounded-2xl border border-white/10 bg-[#14141A] py-2.5 text-xs font-semibold text-zinc-300 hover:border-sky-400/40 hover:text-sky-300 transition inline-flex items-center justify-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                    <span>Spotlight Boost & Atölye</span>
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ALT EDİTORYAL AKSİYON DOCK */}
      {current && !loading && (
        <div className="flex items-center justify-center gap-3.5 pt-0.5">
          <button
            type="button"
            onClick={handleRewind}
            disabled={history.length === 0}
            aria-label="Son kaydırmayı geri al"
            title="Geri Al"
            className="w-11 h-11 rounded-full bg-[#111114] border border-white/10 flex items-center justify-center text-[#A1A1AA] hover:text-[#FAFAFA] hover:border-white/25 disabled:opacity-25 transition active:scale-90"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => triggerSwipe("left")}
            aria-label="Geç"
            style={{
              transform: `scale(${1 + leftProgress * 0.14})`,
              borderColor: leftProgress > 0.15 ? "rgba(250,250,250,0.65)" : undefined,
            }}
            className="w-14 h-14 rounded-full bg-[#111114] border border-white/12 flex items-center justify-center text-[#FAFAFA] hover:border-white/35 transition-transform duration-150 active:scale-90 shadow-lg"
          >
            <X className="w-6 h-6" />
          </button>

          <button
            type="button"
            onClick={() => triggerSwipe("right")}
            aria-label="Beğen"
            style={{
              transform: `scale(${1 + rightProgress * 0.14})`,
            }}
            className="w-16 h-16 rounded-full bg-[#CCFF00] flex items-center justify-center text-[#09090B] shadow-[0_10px_30px_rgba(204,255,0,0.32)] hover:scale-105 transition-transform duration-150 active:scale-90"
          >
            <Heart className="w-7 h-7 fill-current" />
          </button>

          <button
            type="button"
            onClick={() => triggerSwipe("up")}
            disabled={!canSuper}
            aria-label="Süper Kıvılcım"
            title="Süper Kıvılcım"
            style={{
              transform: `scale(${1 + upProgress * 0.16})`,
            }}
            className="relative w-11 h-11 rounded-full bg-[#38BDF8]/12 border border-[#38BDF8]/45 flex items-center justify-center text-[#38BDF8] hover:bg-[#38BDF8]/22 disabled:opacity-30 transition-transform duration-150 active:scale-90"
          >
            <Zap className="w-4 h-4 fill-current" />
            <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-[#38BDF8] font-mono text-[9px] font-black text-[#09090B] flex items-center justify-center tabular-nums">
              {isUnlimitedSparks ? "∞" : sparkCount}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
