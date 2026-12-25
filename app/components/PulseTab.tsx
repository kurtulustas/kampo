"use client";

import React, { startTransition, useEffect, useState } from "react";
import {
  Coins,
  Flag,
  Gift,
  MapPin,
  MessageSquarePlus,
  Radio,
  Send,
  Shield,
  Sparkles,
  Trash2,
} from "lucide-react";
import { formatDurationHms } from "@/lib/blindMatch";
import { GOLDEN_NOTE_COST } from "@/lib/shop";
import {
  CAMPUS_SPOTS,
  type BlindMatchStatusResponse,
  type CampusNoteItem,
  type GrowthStatus,
  type KampoUser,
  type NoteReactionKind,
} from "@/lib/types";
import { GlassesIcon } from "./KampoLogo";
import { useToast } from "./ToastProvider";
import {
  BadgeVectorIcon,
  UserAvatarWithCosmetics,
  UserBadges,
  hasPremiumPresence,
} from "./UserAvatarWithCosmetics";

function ReactionVectorIcon({
  kind,
  className = "w-3 h-3",
}: {
  kind: NoteReactionKind;
  className?: string;
}) {
  if (kind === "SPARK") {
    return (
      <svg viewBox="0 0 16 16" fill="currentColor" className={className}>
        <path d="M8 1L9.8 6.2L15 8L9.8 9.8L8 15L6.2 9.8L1 8L6.2 6.2L8 1Z" />
      </svg>
    );
  }
  if (kind === "JOIN") {
    return (
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
      >
        <path d="M2.5 8.5L6 12L13.5 4.5" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M3 5.5H11V9.5C11 11.7 9.2 13.5 7 13.5C4.8 13.5 3 11.7 3 9.5V5.5Z" />
      <path d="M11 6.5H12.5C13.6 6.5 14.5 7.4 14.5 8.5C14.5 9.6 13.6 10.5 12.5 10.5H11" />
      <path d="M5.5 2.5V3.8M8.5 2.5V3.8" />
    </svg>
  );
}

const REACTION_META: Array<{ kind: NoteReactionKind; label: string }> = [
  { kind: "SPARK", label: "Kıvılcım" },
  { kind: "JOIN", label: "Katılıyorum" },
  { kind: "COFFEE", label: "Kahve?" },
];

function formatRelativeNoteTime(iso: string, nowMs: number | null): string {
  if (!nowMs) return "";
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return "";
  const diffMin = Math.max(0, Math.floor((nowMs - ts) / 60000));
  if (diffMin < 1) return "ŞİMDİ";
  if (diffMin < 60) return `${diffMin} DK`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} SA`;
  return `${Math.floor(diffHr / 24)} GÜN`;
}

const STARTER_NOTES = [
  "Merkez Kütüphane 2. katta filtre kahve molası verecek var mı?",
  "Öğrenci Kafe'de masa oyunu ekibine +1 arıyoruz.",
];

export function PulseTab({
  currentUser,
  universityCode,
  notes,
  loading,
  nowMs,
  blindStatus,
  joiningBlind,
  growth,
  claimingDaily,
  onJoinBlindQueue,
  onLeaveBlindQueue,
  onOpenBlindSession,
  onOpenAdminBlindPreview,
  onClaimDailyReward,
  onCreateNote,
  onReactNote,
  onDeleteNote,
  onReportNote,
  onOpenShop,
  onRequireLogin,
}: {
  currentUser: KampoUser | null;
  universityCode: string;
  notes: CampusNoteItem[];
  loading: boolean;
  nowMs: number | null;
  blindStatus: BlindMatchStatusResponse | null;
  joiningBlind: boolean;
  growth: GrowthStatus | null;
  claimingDaily: boolean;
  onJoinBlindQueue: () => void;
  onLeaveBlindQueue: () => void;
  onOpenBlindSession: (sessionId: string) => void;
  onOpenAdminBlindPreview: () => void;
  onClaimDailyReward: () => void;
  onCreateNote: (payload: { spot: string; content: string; isGolden: boolean }) => Promise<boolean>;
  onReactNote: (noteId: string, kind: NoteReactionKind) => void;
  onDeleteNote: (noteId: string) => void;
  onReportNote: (note: CampusNoteItem) => void;
  onOpenShop: () => void;
  onRequireLogin: () => void;
}) {
  const toast = useToast();
  const [spot, setSpot] = useState(CAMPUS_SPOTS[0]);
  const [content, setContent] = useState("");
  const [isGolden, setIsGolden] = useState(false);
  const [posting, setPosting] = useState(false);

  // Sunucu saatinden beslenen akıcı saniye sayacı
  const [countdownSec, setCountdownSec] = useState<number | null>(null);

  useEffect(() => {
    if (!blindStatus) return;
    const baseSec = blindStatus.secondsRemaining;
    const syncedAt = performance.now();

    startTransition(() => {
      setCountdownSec(baseSec);
    });

    const timer = setInterval(() => {
      const elapsed = Math.floor((performance.now() - syncedAt) / 1000);
      startTransition(() => {
        setCountdownSec(Math.max(0, baseSec - elapsed));
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [blindStatus]);

  const isAdmin = currentUser?.role === "ADMIN";
  const isAdminOrVip = Boolean(isAdmin || currentUser?.isPremium);
  const userCoins = currentUser?.coins ?? 0;

  function handleToggleGolden() {
    if (!currentUser) {
      onRequireLogin();
      return;
    }
    if (!isGolden && !isAdminOrVip && userCoins < GOLDEN_NOTE_COST) {
      toast.vip(
        `Altın Not için ${GOLDEN_NOTE_COST} Coin gerekli (VIP ve Adminlere ücretsiz). Atölyeden Coin veya VIP alabilirsin.`
      );
      onOpenShop();
      return;
    }
    setIsGolden((prev) => !prev);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUser) {
      onRequireLogin();
      return;
    }
    const trimmed = content.trim();
    if (!trimmed) return;

    setPosting(true);
    try {
      const ok = await onCreateNote({ spot, content: trimmed, isGolden });
      if (ok) {
        setContent("");
        if (!isAdminOrVip) {
          setIsGolden(false);
        }
      }
    } finally {
      setPosting(false);
    }
  }

  const windowOpen = Boolean(blindStatus?.isWindowOpen);
  const countdownText =
    countdownSec !== null ? formatDurationHms(countdownSec) : "21:00:00";

  return (
    <div className="flex-1 p-3.5 space-y-3.5 overflow-y-auto animate-tab-fade">
      {/* GÜNLÜK KAMPÜS ÖDÜLÜ (SERİ) BANNER — Sadece ödül hazırsa zarifçe görünür */}
      {currentUser && growth?.canClaimDaily && (
        <div className="rounded-2xl border border-[#CCFF00]/35 bg-linear-to-r from-[#171C12] via-[#121217] to-[#121217] px-3.5 py-2.5 flex items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#CCFF00]/14 border border-[#CCFF00]/35 flex items-center justify-center text-[#CCFF00] shrink-0">
              <Gift className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-white truncate">
                Günlük Kampüs Ödülü Hazır · Gün {(growth.streak % 7) + 1}
              </div>
              <p className="text-[10.5px] text-zinc-400 truncate">
                Serini koru, Kozmetik Atölyesi için Coin biriktir.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={claimingDaily}
            onClick={onClaimDailyReward}
            className="shrink-0 rounded-xl bg-[#CCFF00] px-3 py-1.5 font-mono text-[10.5px] font-black text-[#09090B] hover:brightness-105 active:scale-95 transition disabled:opacity-50"
          >
            {claimingDaily ? "..." : `+${growth.todayRewardCoins} Coin Al`}
          </button>
        </div>
      )}

      {/* === GERÇEK 21.00 KÖR EŞLEŞME (BLIND MATCH) KARTI === */}
      <div className="rounded-3xl border border-white/12 bg-linear-to-br from-[#141826] via-[#121217] to-[#10181D] p-4 space-y-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-sky-300">
            <GlassesIcon className="w-4 h-4 text-[#CCFF00]" />
            <span>21.00 KÖR EŞLEŞME</span>
            {windowOpen && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#CCFF00]/15 border border-[#CCFF00]/40 px-1.5 py-0.5 text-[8.5px] text-[#CCFF00]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#CCFF00] animate-ping" />
                CANLI
              </span>
            )}
          </span>

          <span className="font-mono text-xs font-black text-[#CCFF00] bg-[#09090B]/90 px-2.5 py-1 rounded-full border border-white/14 tabular-nums">
            {windowOpen ? `Kapanış ${countdownText}` : countdownText}
          </span>
        </div>

        <p className="text-xs text-zinc-300 leading-relaxed">
          Her akşam 21.00–22.00 arasında aynı kampüsten gizemli bir öğrenciyle anonim sohbet açılır.{" "}
          <span className="text-zinc-400">
            5 mesaj veya 3 dakika sonunda ikiniz de onaylarsanız profiller açılır ve kalıcı eşleşirsiniz.
          </span>
        </p>

        <div className="flex items-center justify-between gap-2 pt-0.5 flex-wrap">
          <span className="font-mono text-[10px] text-zinc-400 inline-flex items-center gap-1.5">
            <Radio
              className={`w-3.5 h-3.5 ${
                windowOpen || blindStatus?.inQueue
                  ? "text-[#CCFF00] animate-pulse"
                  : "text-zinc-500"
              }`}
            />
            <span>
              {blindStatus?.queueCount
                ? `${blindStatus.queueCount} öğrenci şu an sırada`
                : windowOpen
                  ? "Havuz açık · İlk katılan sen ol"
                  : "TSİ 21.00'de havuz açılır"}
            </span>
          </span>

          <div className="flex items-center gap-2 ml-auto">
            {isAdmin && (
              <button
                type="button"
                onClick={onOpenAdminBlindPreview}
                className="inline-flex items-center gap-1 rounded-xl bg-sky-400/12 hover:bg-sky-400/20 border border-sky-300/35 px-2.5 py-1.5 font-mono text-[10px] font-bold text-sky-200 transition"
              >
                <Shield className="w-3 h-3" />
                <span>Admin Önizleme</span>
              </button>
            )}

            {blindStatus?.activeSessionId ? (
              <button
                type="button"
                onClick={() => onOpenBlindSession(blindStatus.activeSessionId!)}
                className="rounded-xl bg-[#CCFF00] px-3.5 py-1.5 text-xs font-extrabold text-[#09090B] hover:brightness-105 transition shadow-[0_6px_18px_rgba(204,255,0,0.25)]"
              >
                Aktif Sohbete Dön →
              </button>
            ) : blindStatus?.inQueue ? (
              <button
                type="button"
                disabled={joiningBlind}
                onClick={onLeaveBlindQueue}
                className="rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/18 px-3 py-1.5 text-[11px] font-bold text-zinc-100 transition"
              >
                Sıradan Çık (Aranıyor...)
              </button>
            ) : !isAdmin ? (
              <button
                type="button"
                disabled={joiningBlind || (!windowOpen && Boolean(currentUser))}
                onClick={() => {
                  if (!currentUser) {
                    onRequireLogin();
                    return;
                  }
                  onJoinBlindQueue();
                }}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                  windowOpen || !currentUser
                    ? "bg-white/[0.1] hover:bg-white/[0.16] border border-white/20 text-white"
                    : "bg-white/[0.04] border border-white/8 text-zinc-500 cursor-not-allowed"
                }`}
              >
                {joiningBlind
                  ? "Bağlanıyor..."
                  : windowOpen
                    ? "Kör Eşleşmeye Katıl"
                    : "21.00'de Açılır"}
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Kampüs Notu & Altın Not Oluşturucu */}
      <form
        onSubmit={handleSubmit}
        className={`rounded-3xl border p-3.5 space-y-3 transition-all ${
          isGolden
            ? "kampo-golden-note bg-linear-to-br from-amber-400/[0.08] via-[#131318] to-[#111115]"
            : "kampo-glass-card"
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {isGolden ? (
              <BadgeVectorIcon badgeId="vip" className="w-3.5 h-3.5 text-amber-300" />
            ) : (
              <MessageSquarePlus className="w-3.5 h-3.5 text-[#CCFF00]" />
            )}
            <span
              className={`text-xs font-bold ${
                isGolden ? "text-amber-200" : "text-[#FAFAFA]"
              }`}
            >
              {isGolden ? "Altın Not (En Üstte Sabitlenir)" : "Kampüse Not Bırak"}
            </span>
          </div>

          <select
            value={spot}
            onChange={(e) => setSpot(e.target.value)}
            className="rounded-xl border border-white/12 bg-[#09090B] px-2.5 py-1 text-[11px] font-semibold text-[#FAFAFA] outline-none focus:border-[#CCFF00]"
          >
            {CAMPUS_SPOTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2.5">
          <textarea
            rows={2}
            maxLength={240}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={
              isGolden
                ? "Altın notun kampüs duvarının en tepesinde altın çerçeveyle sabitlenir..."
                : "Kampüste birine selam, kahve daveti veya kütüphane çağrısı yaz..."
            }
            className={`w-full rounded-2xl border bg-[#09090B] px-3.5 py-2.5 text-xs text-white placeholder:text-[#71717A] outline-none resize-none transition ${
              isGolden
                ? "border-amber-300/45 focus:border-amber-300"
                : "border-white/10 focus:border-white/30"
            }`}
          />

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleToggleGolden}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                isGolden
                  ? "border-amber-300/60 bg-amber-400/18 text-amber-100 shadow-[0_0_16px_rgba(251,191,36,0.18)]"
                  : "border-white/12 bg-white/[0.05] text-zinc-300 hover:border-amber-300/40"
              }`}
            >
              <BadgeVectorIcon badgeId="vip" className="w-3 h-3 text-amber-300" />
              <span>Altın Not</span>
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                  isGolden
                    ? "bg-amber-300/20 text-amber-200"
                    : "bg-black/40 text-amber-300"
                }`}
              >
                {isAdminOrVip ? "ÜCRETSİZ" : `${GOLDEN_NOTE_COST} C`}
              </span>
            </button>

            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] text-[#71717A] tabular-nums">
                {content.length}/240
              </span>
              <button
                type="submit"
                disabled={posting || content.trim().length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#CCFF00] px-3.5 py-1.5 text-xs font-black text-[#09090B] hover:brightness-105 transition disabled:opacity-35"
              >
                <Send className="w-3 h-3" />
                <span>{posting ? "..." : "Paylaş"}</span>
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* Kampüs Duvarı Akışı */}
      <div className="space-y-2.5 pb-2">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#A1A1AA]">
            KAMPÜS DUVARI {"//"} {universityCode} ({notes.length})
          </h2>
          {currentUser && !isAdminOrVip && (
            <button
              type="button"
              onClick={onOpenShop}
              className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-zinc-300 hover:text-white transition tabular-nums"
            >
              <Coins className="w-3 h-3 text-[#CCFF00]" />
              <span>{userCoins} COIN</span>
            </button>
          )}
        </div>

        {loading ? (
          <div className="space-y-2.5">
            {[1, 2, 3].map((k) => (
              <div
                key={k}
                className="rounded-2xl border border-white/10 bg-[#121216] p-4 space-y-3 animate-pulse"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-full bg-white/10" />
                  <div className="space-y-1.5 flex-1">
                    <div className="h-3.5 w-32 rounded bg-white/12" />
                    <div className="h-2.5 w-24 rounded bg-white/8" />
                  </div>
                </div>
                <div className="h-3.5 w-full rounded bg-white/10" />
              </div>
            ))}
          </div>
        ) : notes.length === 0 ? (
          <div className="rounded-3xl kampo-glass-card p-6 text-center space-y-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#CCFF00]/12 border border-[#CCFF00]/35 flex items-center justify-center mx-auto text-[#CCFF00]">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-black text-[#FAFAFA]">
                {universityCode} duvarında ilk sinyali sen bırak
              </h3>
              <p className="text-xs text-[#A1A1AA]">
                Kütüphaneden, kafeden veya bahçeden tek dokunuşla başla:
              </p>
            </div>
            <div className="space-y-1.5">
              {STARTER_NOTES.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => setContent(sample)}
                  className="w-full rounded-xl border border-white/10 bg-[#18181D] px-3 py-2 text-[11px] text-[#E4E4E7] hover:border-white/25 transition text-left"
                >
                  &ldquo;{sample}&rdquo;
                </button>
              ))}
            </div>
          </div>
        ) : (
          notes.map((n) => {
            const author = n.user;
            const authorPremium = hasPremiumPresence(author);
            const canDelete = Boolean(
              currentUser &&
                (currentUser.role === "ADMIN" ||
                  currentUser.id === n.userId ||
                  (author?.id && currentUser.id === author.id))
            );
            const relTime = formatRelativeNoteTime(n.createdAt, nowMs);
            const counts = n.reactionCounts || { SPARK: 0, JOIN: 0, COFFEE: 0 };
            const myReacts = n.myReactions || [];

            return (
              <article
                key={n.id}
                className={`rounded-2xl border p-3.5 space-y-2.5 transition ${
                  n.isGolden
                    ? "kampo-golden-note bg-linear-to-br from-amber-400/[0.08] via-[#131318] to-[#0E1015]"
                    : "kampo-glass-card hover:border-white/16"
                }`}
              >
                {n.isGolden && (
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/16 border border-amber-300/45 px-2 py-0.5 font-mono text-[8.5px] font-bold uppercase tracking-wider text-amber-200">
                      <BadgeVectorIcon badgeId="vip" className="w-2.5 h-2.5 text-amber-300" />
                      <span>ALTIN NOT</span>
                    </span>
                    <span className="font-mono text-[9px] uppercase tracking-wider text-amber-200/70">
                      SABİTLENMİŞ
                    </span>
                  </div>
                )}

                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-3 min-w-0 pl-0.5">
                    <UserAvatarWithCosmetics user={author} size="sm" nowMs={nowMs} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`text-xs font-extrabold truncate ${
                            authorPremium ? "kampo-name-shimmer" : "text-[#FAFAFA]"
                          }`}
                        >
                          {author?.name || "Kampüs Öğrencisi"}
                        </span>
                        <UserBadges user={author} size="xs" nowMs={nowMs} />
                        {n.isAuthorActive && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 border border-emerald-400/30 px-1.5 py-[1px] font-mono text-[8.5px] font-semibold text-emerald-300">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                            Kampüste aktif
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 font-mono text-[10px] text-[#A1A1AA] mt-0.5 flex-wrap">
                        <span className="inline-flex items-center gap-0.5 font-semibold text-zinc-200">
                          <MapPin className="w-2.5 h-2.5 text-[#CCFF00]" />
                          {n.spot}
                        </span>
                        {author?.department && (
                          <>
                            <span className="text-[#52525B]">/</span>
                            <span className="truncate max-w-36">{author.department}</span>
                          </>
                        )}
                        {relTime && (
                          <>
                            <span className="text-[#52525B]">/</span>
                            <span>{relTime}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {canDelete ? (
                    <button
                      type="button"
                      onClick={() => onDeleteNote(n.id)}
                      className="shrink-0 text-[#71717A] hover:text-rose-400 p-1.5 rounded-xl hover:bg-rose-500/10 transition"
                      title="Notu Sil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    currentUser && (
                      <button
                        type="button"
                        onClick={() => onReportNote(n)}
                        className="shrink-0 text-[#71717A] hover:text-[#FAFAFA] p-1.5 rounded-xl hover:bg-white/6 transition"
                        title="Notu Bildir"
                      >
                        <Flag className="w-3.5 h-3.5" />
                      </button>
                    )
                  )}
                </div>

                <p
                  className={`text-xs leading-relaxed break-words ${
                    n.isGolden ? "text-[#FAFAFA] font-medium" : "text-[#E4E4E7]"
                  }`}
                >
                  {n.content}
                </p>

                {/* 1-Dokunuş Özel SVG Tepki Çubuğu */}
                <div className="pt-1 flex items-center gap-1.5 flex-wrap">
                  {REACTION_META.map((rm) => {
                    const count = counts[rm.kind] || 0;
                    const active = myReacts.includes(rm.kind);
                    return (
                      <button
                        key={rm.kind}
                        type="button"
                        onClick={() => {
                          if (!currentUser) {
                            onRequireLogin();
                            return;
                          }
                          onReactNote(n.id, rm.kind);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-semibold transition active:scale-95 ${
                          active
                            ? "border-[#CCFF00]/45 bg-[#CCFF00]/14 text-[#CCFF00]"
                            : "border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:text-zinc-200 hover:border-white/18"
                        }`}
                      >
                        <ReactionVectorIcon kind={rm.kind} className="w-3 h-3" />
                        <span>{rm.label}</span>
                        {count > 0 && (
                          <span className="font-mono text-[10px] font-bold tabular-nums">
                            {count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
