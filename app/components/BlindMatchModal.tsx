"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Check, Eye, Lock, Send, Shield, Sparkles, X } from "lucide-react";
import {
  BLIND_ICEBREAKERS,
  BLIND_REVEAL_MESSAGE_THRESHOLD,
  BLIND_REVEAL_SECONDS_THRESHOLD,
} from "@/lib/blindMatch";
import { getShopItem } from "@/lib/shop";
import {
  mapPublicUserToCampusProfile,
  type BlindMessageItem,
  type BlindSessionPayload,
  type CampusProfile,
  type KampoUser,
} from "@/lib/types";
import { GlassesIcon } from "./KampoLogo";
import { useToast } from "./ToastProvider";
import {
  AmbientCardParticles,
  AvatarOrnamentSvg,
  UserAvatarWithCosmetics,
  UserBadges,
} from "./UserAvatarWithCosmetics";

const PREVIEW_SIM_REPLIES = [
  "Bence kesinlikle Merkez Kütüphane'nin üst kat terası, akşamüstü çok sakin oluyor.",
  "Şu an tam bir gece çalışma listesi açık, tahmin ettiğinden daha sakin olabilir.",
  "Kahve molası fikri kulağa tehlikeli derecede iyi geliyor bu arada.",
  "5 mesaja yaklaştık sanırım, kimlikleri açmaya hazır mısın?",
];

export function BlindMatchModal({
  open,
  sessionId,
  previewMode = false,
  currentUser,
  nowMs,
  onClose,
  onRevealedMatch,
}: {
  open: boolean;
  sessionId: string | null;
  previewMode?: boolean;
  currentUser: KampoUser | null;
  nowMs: number | null;
  onClose: () => void;
  onRevealedMatch: (matchedProfile: CampusProfile) => void;
}) {
  const toast = useToast();
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const [session, setSession] = useState<BlindSessionPayload | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [revealing, setRevealing] = useState(false);

  // Admin güvenli yerel önizleme durumu (veritabanına veya gerçek kuyruğa dokunmaz)
  const [previewMsgs, setPreviewMsgs] = useState<BlindMessageItem[]>([
    {
      id: "pv-1",
      sender: "them",
      content: "Selam! 21.00 Kör Eşleşme'de denk geldik, buz kırıcı soruya ne diyorsun?",
      time: "21:01",
    },
  ]);
  const [previewForceUnlocked, setPreviewForceUnlocked] = useState(false);
  const [previewRevealed, setPreviewRevealed] = useState(false);

  const loadSession = useCallback(async () => {
    if (!sessionId || previewMode) return;
    try {
      const res = await fetch(
        `/api/blind-match/session?sessionId=${encodeURIComponent(sessionId)}`
      );
      const data = await res.json();
      if (res.ok && data.session) {
        setSession(data.session as BlindSessionPayload);
      }
    } catch {
      // Arka plan yoklama hatasını sessizce geç
    }
  }, [sessionId, previewMode]);

  useEffect(() => {
    if (!open || previewMode || !sessionId) return;
    const t = setTimeout(() => {
      loadSession();
    }, 0);
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        loadSession();
      }
    }, 2800);
    return () => {
      clearTimeout(t);
      clearInterval(interval);
    };
  }, [open, previewMode, sessionId, loadSession]);

  const activeMessageList = previewMode ? previewMsgs : session?.messages || [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeMessageList.length, previewRevealed, session?.status]);

  if (!open) return null;

  // Admin Önizleme verisi oluştur
  const activePayload: BlindSessionPayload | null = previewMode
    ? {
        id: "admin-preview",
        university: currentUser?.university || "ADU",
        myAlias: "Gizemli Öğrenci • #19",
        partnerAlias: "Gizemli Öğrenci • #42",
        partnerHint: "Mimarlık Fakültesi",
        partnerCosmetics: {
          activeCrown: "gold_crown",
          activeFrame: "prism_glass",
        },
        icebreaker: BLIND_ICEBREAKERS[0],
        status: previewRevealed ? "REVEALED" : "ACTIVE",
        myRevealAccepted: previewRevealed,
        partnerRevealAccepted: previewRevealed,
        canReveal:
          previewForceUnlocked || previewMsgs.length >= BLIND_REVEAL_MESSAGE_THRESHOLD,
        messagesNeededForReveal: Math.max(
          0,
          BLIND_REVEAL_MESSAGE_THRESHOLD - previewMsgs.length
        ),
        secondsNeededForReveal: previewForceUnlocked ? 0 : 120,
        totalMessages: previewMsgs.length,
        elapsedSeconds: 60,
        remainingSessionSeconds: 840,
        matchId: null,
        partnerProfile: previewRevealed
          ? {
              id: "preview-partner",
              name: "Önizleme Öğrencisi",
              age: 21,
              university: currentUser?.university || "ADU",
              faculty: "Mimarlık Fakültesi",
              department: "Mimarlık • 3. Sınıf",
              bio: "Bu kart yalnızca Admin Önizleme modunda yerel tasarım testi için gösterilir.",
              role: "USER",
              isPremium: true,
              activeCrown: "gold_crown",
              activeFrame: "prism_glass",
              activeBadge: "vip,night_badge",
              boostedUntil: null,
              intentMode: "STUDY_COFFEE",
              interests: ["Gece Kahvesi", "Analog Fotoğraf", "Sinema"],
              photos: [],
              promptQuestion: "Kampüste favori köşem",
              promptAnswer: "Stüdyo çıkışı Merkez Kafe terası.",
              matchScore: 94,
              commonInterests: ["Gece Kahvesi", "Sinema"],
            }
          : null,
        messages: previewMsgs,
      }
    : session;

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || sending) return;

    if (previewMode) {
      const myMsg: BlindMessageItem = {
        id: `pv-me-${previewMsgs.length + 1}`,
        sender: "me",
        content: trimmed,
        time: "Şimdi",
      };
      setDraft("");
      setPreviewMsgs((prev) => [...prev, myMsg]);
      setTimeout(() => {
        setPreviewMsgs((prev) => {
          const replyIdx =
            Math.floor(prev.length / 2) % PREVIEW_SIM_REPLIES.length;
          return [
            ...prev,
            {
              id: `pv-them-${prev.length + 1}`,
              sender: "them",
              content: PREVIEW_SIM_REPLIES[replyIdx],
              time: "Şimdi",
            },
          ];
        });
      }, 650);
      return;
    }

    if (!sessionId) return;
    setSending(true);
    try {
      const res = await fetch("/api/blind-match/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          action: "message",
          content: trimmed,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Mesaj gönderilemedi.");
      } else if (data.session) {
        setDraft("");
        setSession(data.session as BlindSessionPayload);
      }
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setSending(false);
    }
  }

  async function handleRequestReveal() {
    if (previewMode) {
      setPreviewRevealed(true);
      toast.success("Admin Önizleme: Kimlik açma kutlaması simüle edildi!");
      return;
    }
    if (!sessionId || revealing) return;
    setRevealing(true);
    try {
      const res = await fetch("/api/blind-match/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, action: "reveal" }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Kimlik açma isteği gönderilemedi.");
      } else if (data.session) {
        setSession(data.session as BlindSessionPayload);
        if (data.revealed) {
          toast.success("İkiniz de onayladınız! Profiller açıldı ve kalıcı eşleşme kuruldu.");
        } else {
          toast.info("Kimlik açma isteğin iletildi. Karşı tarafın onayı bekleniyor...");
        }
      }
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setRevealing(false);
    }
  }

  async function handleLeaveSession() {
    if (previewMode) {
      onClose();
      return;
    }
    if (sessionId && activePayload?.status === "ACTIVE") {
      await fetch("/api/blind-match/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, action: "leave" }),
      }).catch(() => null);
    }
    onClose();
  }

  const crown = getShopItem(activePayload?.partnerCosmetics.activeCrown);
  const frame = getShopItem(activePayload?.partnerCosmetics.activeFrame);
  const remainMin = activePayload
    ? String(Math.floor(activePayload.remainingSessionSeconds / 60)).padStart(2, "0")
    : "15";
  const remainSec = activePayload
    ? String(activePayload.remainingSessionSeconds % 60).padStart(2, "0")
    : "00";

  const unlockSecMin = activePayload
    ? String(Math.floor(activePayload.secondsNeededForReveal / 60)).padStart(2, "0")
    : "03";
  const unlockSecRem = activePayload
    ? String(activePayload.secondsNeededForReveal % 60).padStart(2, "0")
    : "00";

  return (
    <div className="fixed inset-0 z-80 flex items-center justify-center bg-[#040407]/86 backdrop-blur-2xl sm:p-4">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed w-120 h-120 rounded-full bg-indigo-500/12 blur-3xl"
      />

      <div className="relative w-full sm:max-w-[448px] h-dvh sm:h-[86vh] sm:rounded-[32px] sm:border border-white/12 bg-[#0C0C11] text-[#FAFAFA] flex flex-col justify-between overflow-hidden shadow-[0_32px_100px_rgba(0,0,0,0.92)] animate-modal-pop">
        {/* ÜST BAR */}
        <div className="px-4 py-3 border-b border-white/[0.08] bg-[#121218]/95 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative">
              <div
                className={`w-10 h-10 rounded-full bg-[#1C1C26] flex items-center justify-center font-mono text-xs font-bold text-sky-300 ${
                  activePayload?.status === "REVEALED"
                    ? ""
                    : "blur-[3.5px] select-none"
                } ${frame ? frame.previewClass : "ring-1 ring-white/15"}`}
              >
                ?
              </div>
              {crown && (
                <AvatarOrnamentSvg
                  ornamentId={crown.id}
                  layer="front"
                  className="absolute -inset-[6px] opacity-80"
                />
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-extrabold text-white truncate">
                  {activePayload?.status === "REVEALED" && activePayload.partnerProfile
                    ? `${activePayload.partnerProfile.name}, ${activePayload.partnerProfile.age}`
                    : activePayload?.partnerAlias || "Gizemli Öğrenci"}
                </span>
                {previewMode && (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-sky-400/15 border border-sky-300/40 px-1.5 py-0.5 font-mono text-[8.5px] font-bold text-sky-300">
                    <Shield className="w-2.5 h-2.5" /> ÖNİZLEME
                  </span>
                )}
              </div>
              <div className="font-mono text-[10px] text-zinc-400 truncate">
                {activePayload?.partnerHint || "Kampüs"} · Kalan {remainMin}:{remainSec}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLeaveSession}
            className="rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-300 hover:text-white inline-flex items-center gap-1 transition shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            <span>Kapat</span>
          </button>
        </div>

        {/* KARŞILIKLI KİMLİK AÇILMA KUTLAMA EKRANI */}
        {activePayload?.status === "REVEALED" && activePayload.partnerProfile ? (
          <div className="relative flex-1 p-6 flex flex-col items-center justify-between text-center overflow-y-auto">
            <AmbientCardParticles active />

            <div className="relative z-10 pt-3 space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#CCFF00]/14 border border-[#CCFF00]/40 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#CCFF00]">
                <Sparkles className="w-3 h-3" />
                KİMLİKLER AÇILDI
              </span>
              <h2 className="text-2xl font-black tracking-tight text-white">
                {activePayload.partnerProfile.name},{" "}
                <span className="text-zinc-400 font-semibold">
                  {activePayload.partnerProfile.age}
                </span>
              </h2>
              <p className="text-xs text-zinc-400">
                {activePayload.partnerProfile.faculty} ·{" "}
                {activePayload.partnerProfile.department}
              </p>
              <div className="flex justify-center pt-1">
                <UserBadges user={activePayload.partnerProfile} size="xs" nowMs={nowMs} />
              </div>
            </div>

            <div className="relative z-10 my-4 flex flex-col items-center gap-3">
              <UserAvatarWithCosmetics
                user={activePayload.partnerProfile}
                size="xl"
                nowMs={nowMs}
              />
              <span className="rounded-full bg-white/[0.06] border border-white/14 px-3 py-1 font-mono text-xs font-bold text-[#CCFF00]">
                %{activePayload.partnerProfile.matchScore} Kampüs Uyumu
              </span>
              <p className="text-xs text-zinc-300 max-w-72 leading-relaxed">
                &ldquo;{activePayload.partnerProfile.bio}&rdquo;
              </p>
            </div>

            <div className="relative z-10 w-full space-y-2">
              {previewMode ? (
                <button
                  type="button"
                  onClick={() => {
                    setPreviewRevealed(false);
                    onClose();
                  }}
                  className="w-full rounded-2xl bg-[#CCFF00] py-3 text-xs font-extrabold text-[#09090B] hover:brightness-105 transition"
                >
                  Admin Önizlemeyi Tamamla
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (!activePayload.partnerProfile) return;
                    const mapped = mapPublicUserToCampusProfile(
                      activePayload.partnerProfile,
                      {
                        matchId: activePayload.matchId || undefined,
                        lastMessageText:
                          "21.00 Kör Eşleşme'de kimliklerimizi açtık, selam!",
                      }
                    );
                    onRevealedMatch(mapped);
                  }}
                  className="w-full rounded-2xl bg-[#CCFF00] py-3.5 text-xs font-extrabold text-[#09090B] hover:brightness-105 transition shadow-[0_10px_28px_rgba(204,255,0,0.25)]"
                >
                  Kalıcı Sohbete Geç →
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* BUZ KIRICI & KİMLİK KİLİDİ DURUM ÇUBUĞU */}
            <div className="px-4 py-2.5 border-b border-white/[0.07] bg-[#101017] space-y-2 shrink-0">
              <div className="rounded-2xl border border-indigo-400/25 bg-indigo-500/[0.07] px-3 py-2 flex items-start gap-2">
                <GlassesIcon className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
                <div className="text-[11px] leading-snug">
                  <span className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-sky-300 block">
                    GECENİN BUZ KIRICI SORUSU
                  </span>
                  <span className="text-zinc-100 font-medium">
                    {activePayload?.icebreaker || "Kampüste favori kaçış noktan neresi?"}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                {activePayload?.canReveal ? (
                  <button
                    type="button"
                    disabled={revealing || activePayload.myRevealAccepted}
                    onClick={handleRequestReveal}
                    className={`w-full rounded-xl py-2 px-3 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition ${
                      activePayload.myRevealAccepted
                        ? "bg-[#CCFF00]/14 border border-[#CCFF00]/40 text-[#CCFF00]"
                        : "bg-[#CCFF00] text-[#09090B] hover:brightness-105 shadow-[0_6px_20px_rgba(204,255,0,0.22)]"
                    }`}
                  >
                    {activePayload.myRevealAccepted ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Onayladın · Karşı Taraf Bekleniyor...</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>
                          {activePayload.partnerRevealAccepted
                            ? "Karşı Taraf Hazır! Kimliği Aç & Eşleş"
                            : "Kimliği Aç & Eşleş"}
                        </span>
                      </>
                    )}
                  </button>
                ) : (
                  <div className="w-full flex items-center justify-between rounded-xl bg-white/[0.04] border border-white/[0.08] px-3 py-1.5 text-[10.5px] text-zinc-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Lock className="w-3 h-3 text-sky-300" />
                      <span>
                        Kimlik Kilidi:{" "}
                        <strong className="text-zinc-200">
                          {activePayload?.totalMessages ?? 0}/
                          {BLIND_REVEAL_MESSAGE_THRESHOLD} mesaj
                        </strong>{" "}
                        veya{" "}
                        <strong className="font-mono text-zinc-200">
                          {unlockSecMin}:{unlockSecRem}
                        </strong>
                      </span>
                    </span>

                    {previewMode && (
                      <button
                        type="button"
                        onClick={() => setPreviewForceUnlocked(true)}
                        className="font-mono text-[9.5px] font-bold text-sky-300 hover:underline"
                      >
                        Kilidi Aç (Test)
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* ANONİM MESAJ AKIŞI */}
            <div className="flex-1 p-4 space-y-2.5 overflow-y-auto">
              <div className="text-center font-mono text-[9.5px] uppercase tracking-[0.16em] text-zinc-500">
                Senin Kod Adın: {activePayload?.myAlias || "Gizemli Öğrenci"}
              </div>

              {activeMessageList.length === 0 && (
                <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4 text-center text-xs text-zinc-400">
                  İkiniz de tamamen anonimsiniz. Buz kırıcı soruya yanıt vererek sohbeti başlat!
                </div>
              )}

              {activeMessageList.map((m) => (
                <div
                  key={m.id}
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.sender === "me"
                      ? "ml-auto rounded-br-sm bg-linear-to-br from-[#232730] to-[#191B23] border border-white/15 text-zinc-100"
                      : "rounded-bl-sm bg-[#14141B] border border-indigo-400/20 text-zinc-200"
                  }`}
                >
                  <p className="break-words">{m.content}</p>
                  <span className="block font-mono text-[9px] text-zinc-500 mt-1 text-right">
                    {m.time}
                  </span>
                </div>
              ))}

              {activePayload?.status === "ENDED" && (
                <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3 text-center text-xs text-rose-200">
                  Bu Kör Eşleşme oturumu sona erdi. Havuza tekrar katılarak yeni bir frekans
                  yakalayabilirsin.
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            {/* MESAJ GİRİŞ KUTUSU (iOS Klavye Uyumlu) */}
            <form
              onSubmit={handleSend}
              className="p-3 pb-safe border-t border-white/[0.08] bg-[#101015] flex items-center gap-2 shrink-0"
            >
              <input
                type="text"
                maxLength={400}
                disabled={activePayload?.status === "ENDED"}
                value={draft}
                onFocus={() =>
                  setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 180)
                }
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Anonim mesajını yaz..."
                className="flex-1 rounded-2xl border border-white/12 bg-[#08080B] px-4 py-2.5 text-xs text-white placeholder:text-zinc-500 outline-none focus:border-sky-400/60 transition disabled:opacity-40"
              />
              <button
                type="submit"
                disabled={!draft.trim() || sending || activePayload?.status === "ENDED"}
                className="w-10 h-10 rounded-2xl bg-[#CCFF00] flex items-center justify-center text-[#09090B] hover:brightness-105 active:scale-95 transition disabled:opacity-35 shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export function getBlindThresholdHint(): string {
  return `${BLIND_REVEAL_MESSAGE_THRESHOLD} mesaj veya ${Math.floor(
    BLIND_REVEAL_SECONDS_THRESHOLD / 60
  )} dk`;
}
