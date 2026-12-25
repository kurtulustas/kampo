"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  Coffee,
  Flag,
  Heart,
  Info,
  Lock,
  MessageCircle,
  Send,
  Sparkles,
  Zap,
} from "lucide-react";
import {
  INTENT_META,
  QUICK_OPENERS,
  type CampusProfile,
  type ChatMessage,
  type KampoUser,
  type LikesResponse,
  type PublicCampusUser,
} from "@/lib/types";
import { getShopItem } from "@/lib/shop";
import {
  AvatarOrnamentSvg,
  BadgeVectorIcon,
  UserAvatarWithCosmetics,
  UserBadges,
  hasPremiumPresence,
} from "./UserAvatarWithCosmetics";

export function ChatsTab({
  currentUser,
  matchedProfiles,
  loadingMatches,
  likesData,
  loadingLikes,
  activeChatUser,
  messagesByChat,
  nowMs,
  onSelectChat,
  onSendMessage,
  onAcceptLike,
  onOpenShop,
  onGoDiscover,
  onReportUser,
  onRequireLogin,
}: {
  currentUser: KampoUser | null;
  matchedProfiles: CampusProfile[];
  loadingMatches: boolean;
  likesData: LikesResponse;
  loadingLikes: boolean;
  activeChatUser: CampusProfile | null;
  messagesByChat: Record<string, ChatMessage[]>;
  nowMs: number | null;
  onSelectChat: (profile: CampusProfile | null) => void;
  onSendMessage: (target: CampusProfile, text: string) => void;
  onAcceptLike: (user: PublicCampusUser) => Promise<void>;
  onOpenShop: (initialTab?: "crown" | "coins" | "boost") => void;
  onGoDiscover: () => void;
  onReportUser: (profile: CampusProfile) => void;
  onRequireLogin: () => void;
}) {
  const [chatInfoOpen, setChatInfoOpen] = useState(false);
  const [draftMessage, setDraftMessage] = useState("");
  const [busyLikeId, setBusyLikeId] = useState<string | null>(null);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  const activeChatKey = activeChatUser ? activeChatUser.matchId || activeChatUser.id : "";
  const activeMessages = activeChatKey ? messagesByChat[activeChatKey] || [] : [];

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeMessages.length, activeChatKey]);

  // === AKTİF SOHBET EKRANI ===
  if (activeChatUser) {
    const partnerPremium = hasPremiumPresence(activeChatUser);

    return (
      <div className="flex-1 flex flex-col justify-between overflow-hidden animate-tab-fade">
        <div className="px-3.5 py-2.5 border-b border-white/10 bg-[#111114]/95 backdrop-blur-md flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setChatInfoOpen(false);
              onSelectChat(null);
            }}
            className="inline-flex items-center gap-0.5 rounded-xl px-2 py-1.5 text-xs font-semibold text-[#A1A1AA] hover:text-white hover:bg-white/[0.06] transition shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Geri</span>
          </button>

          <div
            onClick={() => setChatInfoOpen((v) => !v)}
            className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"
          >
            <UserAvatarWithCosmetics
              user={activeChatUser}
              size="sm"
              imageOverride={activeChatUser.slides[0]?.image}
              showOnline
              nowMs={nowMs}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span
                  className={`text-xs font-black truncate ${
                    partnerPremium ? "kampo-name-shimmer" : "text-[#FAFAFA]"
                  }`}
                >
                  {activeChatUser.name}, {activeChatUser.age}
                </span>
                <UserBadges user={activeChatUser} size="xs" nowMs={nowMs} />
              </div>
              <div className="font-mono text-[10px] text-[#A1A1AA] truncate">
                <span className="text-[#CCFF00] font-bold">{activeChatUser.matchScore}%</span> •{" "}
                {activeChatUser.department}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setChatInfoOpen((v) => !v)}
              aria-label="Profil özeti"
              className={`p-1.5 rounded-xl transition ${
                chatInfoOpen
                  ? "bg-[#CCFF00]/15 text-[#CCFF00]"
                  : "text-[#A1A1AA] hover:text-white hover:bg-white/[0.06]"
              }`}
            >
              <Info className="w-4 h-4" />
            </button>
            {currentUser && (
              <button
                type="button"
                onClick={() => onReportUser(activeChatUser)}
                aria-label="Kullanıcıyı bildir"
                title="Kullanıcıyı Bildir"
                className="p-1.5 rounded-xl text-[#A1A1AA] hover:text-rose-400 hover:bg-white/[0.06] transition"
              >
                <Flag className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {chatInfoOpen && (
          <div className="px-4 py-3 border-b border-white/10 bg-[#18181B] space-y-2 text-xs animate-tab-fade">
            <div className="flex items-center justify-between font-mono text-[10px] text-[#A1A1AA]">
              <span>
                {activeChatUser.faculty} {"//"} {activeChatUser.department}
              </span>
              <span className="text-[#CCFF00] font-bold shrink-0">
                {INTENT_META[activeChatUser.intent].short.toUpperCase()}
              </span>
            </div>
            <p className="text-[11px] text-[#E4E4E7] leading-relaxed">{activeChatUser.bio}</p>
            <div className="rounded-xl border border-white/10 bg-[#09090B] px-3 py-2">
              <div className="font-mono text-[10px] font-bold text-[#CCFF00]">
                {activeChatUser.promptQuestion}
              </div>
              <div className="text-[11px] text-[#FAFAFA] mt-0.5">
                &ldquo;{activeChatUser.promptAnswer}&rdquo;
              </div>
            </div>
          </div>
        )}

        <div className="flex-1 p-4 space-y-2.5 overflow-y-auto">
          <div className="text-center font-mono text-[10px] uppercase tracking-[0.2em] text-[#52525B] py-1">
            KAMPO // DOĞRULANMIŞ SOHBET
          </div>

          {activeMessages.length === 0 && (
            <div className="rounded-3xl border border-white/10 bg-[#111114] p-4 text-center space-y-3">
              <div className="w-10 h-10 rounded-2xl bg-[#CCFF00]/12 border border-[#CCFF00]/35 flex items-center justify-center mx-auto text-[#CCFF00]">
                <Coffee className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-bold text-[#FAFAFA]">İlk mesajı sen gönder</p>
                {activeChatUser.commonInterests[0] && (
                  <p className="text-[11px] text-[#A1A1AA]">
                    Ortak frekans:{" "}
                    <span className="text-[#CCFF00] font-semibold">
                      {activeChatUser.commonInterests[0]}
                    </span>
                  </p>
                )}
              </div>
              <div className="flex flex-wrap justify-center gap-1.5">
                {QUICK_OPENERS.map((opener) => (
                  <button
                    key={opener}
                    type="button"
                    onClick={() => onSendMessage(activeChatUser, opener)}
                    className="rounded-full border border-white/12 bg-[#18181B] px-3 py-1.5 text-[11px] text-[#E4E4E7] hover:border-[#CCFF00]/60 hover:text-[#CCFF00] transition"
                  >
                    {opener}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeMessages.map((msg) => (
            <div
              key={msg.id}
              className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed transition-opacity ${
                msg.sender === "me"
                  ? "ml-auto rounded-br-sm bg-linear-to-br from-[#23272F] to-[#191B22] border border-white/14 text-zinc-100 shadow-md"
                  : "rounded-bl-sm bg-[#131318] border border-white/[0.08] text-zinc-200"
              } ${msg.pending ? "opacity-70" : "opacity-100"}`}
            >
              <p className="break-words">{msg.text}</p>
              <span
                className={`block font-mono text-[9px] mt-1 text-right tabular-nums ${
                  msg.sender === "me" ? "text-[#CCFF00]/80" : "text-zinc-500"
                }`}
              >
                {msg.pending ? "GÖNDERİLİYOR" : msg.time}
              </span>
            </div>
          ))}

          <div ref={chatBottomRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!draftMessage.trim()) return;
            onSendMessage(activeChatUser, draftMessage);
            setDraftMessage("");
          }}
          className="p-3 pb-safe border-t border-white/10 bg-[#0E0E11] flex items-center gap-2 shrink-0"
        >
          <input
            type="text"
            maxLength={600}
            value={draftMessage}
            onFocus={() =>
              setTimeout(
                () => chatBottomRef.current?.scrollIntoView({ behavior: "smooth" }),
                180
              )
            }
            onChange={(e) => setDraftMessage(e.target.value)}
            placeholder="Mesajını yaz..."
            className="flex-1 rounded-2xl border border-white/12 bg-[#09090B] px-4 py-2.5 text-xs text-white placeholder:text-[#71717A] outline-none focus:border-white/35 transition"
          />
          <button
            type="submit"
            disabled={!draftMessage.trim()}
            className="w-10 h-10 rounded-2xl bg-[#CCFF00] flex items-center justify-center text-[#09090B] hover:brightness-105 active:scale-95 transition disabled:opacity-35"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    );
  }

  // === EŞLEŞMELER & SENİ BEĞENENLER LİSTESİ ===
  return (
    <div className="flex-1 p-3.5 space-y-5 overflow-y-auto animate-tab-fade">
      {/* SENİ BEĞENENLER (WHO LIKED YOU) */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#FAFAFA] flex items-center gap-1.5">
              <BadgeVectorIcon badgeId="vip" className="w-3 h-3 text-[#CCFF00]" />
              <span>SENİ BEĞENENLER</span>
            </h2>
            <span className="rounded-full bg-[#CCFF00]/14 border border-[#CCFF00]/40 px-2 py-0.5 font-mono text-[10px] font-black text-[#CCFF00] tabular-nums">
              {likesData.count}
            </span>
          </div>

          {!likesData.unlocked && currentUser && (
            <button
              type="button"
              onClick={() => onOpenShop("coins")}
              className="inline-flex items-center gap-1 rounded-full bg-[#CCFF00] px-2.5 py-1 font-mono text-[9px] font-black text-[#09090B] hover:brightness-105 transition"
            >
              <Lock className="w-2.5 h-2.5" />
              <span>VIP İLE AÇ</span>
            </button>
          )}
          {likesData.unlocked && (
            <span className="font-mono text-[10px] font-bold text-[#38BDF8]">
              {currentUser?.role === "ADMIN" ? "ADMIN AÇIK" : "VIP AÇIK"}
            </span>
          )}
        </div>

        {loadingLikes ? (
          <div className="flex gap-2.5 overflow-x-auto no-scrollbar">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="w-28 h-36 shrink-0 rounded-2xl border border-white/10 bg-[#111114] animate-pulse"
              />
            ))}
          </div>
        ) : !currentUser ? (
          <div className="rounded-2xl border border-white/10 bg-[#111114] p-3.5 flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-[#FAFAFA]">
                Seni kimlerin beğendiğini gör
              </div>
              <p className="text-[11px] text-[#A1A1AA]">
                .edu.tr hesabınla giriş yap ve kampüsteki beğenilerini yakala.
              </p>
            </div>
            <button
              type="button"
              onClick={onRequireLogin}
              className="shrink-0 rounded-xl bg-[#CCFF00] px-3 py-2 text-[11px] font-black text-[#09090B]"
            >
              Giriş Yap
            </button>
          </div>
        ) : likesData.count === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#111114] p-3.5 flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-[#FAFAFA]">
                Henüz bekleyen yeni beğeni yok
              </div>
              <p className="text-[11px] text-[#A1A1AA]">
                Spotlight Boost ile Keşfet&apos;in en üstüne çıkıp öne geçebilirsin.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenShop("boost")}
              className="shrink-0 inline-flex items-center gap-1 rounded-xl border border-[#CCFF00]/45 bg-[#CCFF00]/12 px-3 py-2 font-mono text-[10px] font-black text-[#CCFF00] hover:bg-[#CCFF00]/20 transition"
            >
              <BadgeVectorIcon badgeId="boost" className="w-3 h-3" />
              <span>BOOST</span>
            </button>
          </div>
        ) : (
          <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
            {likesData.items.map((item) => {
              if (item.locked) {
                const crown = getShopItem(item.teaser.activeCrown);
                const frame = getShopItem(item.teaser.activeFrame);
                return (
                  <button
                    key={item.swipeId}
                    type="button"
                    onClick={() => onOpenShop("coins")}
                    className="relative w-32 shrink-0 rounded-2xl border border-white/12 bg-[#111114] p-3 flex flex-col items-center justify-between gap-2 text-center overflow-hidden group hover:border-[#CCFF00]/60 transition"
                  >
                    {item.isSuper && (
                      <span className="absolute top-2 right-2 inline-flex items-center gap-0.5 rounded-full bg-[#38BDF8] text-[#09090B] px-1.5 py-0.5 font-mono text-[8px] font-black">
                        <Zap className="w-2 h-2 fill-current" />
                        SÜPER
                      </span>
                    )}

                    <div className="relative mt-2">
                      <div
                        className={`w-12 h-12 rounded-full bg-[#18181B] flex items-center justify-center font-mono text-base font-black text-white/75 blur-[5px] select-none ${
                          frame ? frame.previewClass : "ring-1 ring-[#CCFF00]/40"
                        }`}
                      >
                        {item.teaser.initial}
                      </div>
                      {crown && (
                        <AvatarOrnamentSvg
                          ornamentId={crown.id}
                          className="absolute -inset-2 blur-[1.5px]"
                        />
                      )}
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="w-6 h-6 rounded-full bg-[#09090B]/90 border border-[#CCFF00]/55 flex items-center justify-center text-[#CCFF00]">
                          <Lock className="w-3 h-3" />
                        </span>
                      </div>
                    </div>

                    <div className="space-y-0.5 w-full">
                      <div className="font-mono text-[11px] font-bold text-[#FAFAFA]">
                        {item.teaser.initial}•••, {item.teaser.age}
                      </div>
                      <div className="text-[10px] text-[#A1A1AA] truncate">
                        {item.teaser.faculty}
                      </div>
                    </div>

                    <span className="w-full rounded-xl bg-white/[0.07] border border-white/14 py-1 font-mono text-[9px] font-bold text-zinc-100 group-hover:bg-white/[0.14] transition">
                      Kilidi Aç
                    </span>
                  </button>
                );
              }

              const admirer = item.user;
              const isBusy = busyLikeId === admirer.id;

              return (
                <div
                  key={item.swipeId}
                  className="relative w-36 shrink-0 rounded-2xl border border-white/12 bg-[#111114] p-3 flex flex-col items-center justify-between gap-2 text-center"
                >
                  {item.isSuper && (
                    <span className="absolute top-2 right-2 inline-flex items-center gap-0.5 rounded-full bg-[#38BDF8] text-[#09090B] px-1.5 py-0.5 font-mono text-[8px] font-black z-20">
                      <Zap className="w-2 h-2 fill-current" />
                      SÜPER
                    </span>
                  )}

                  <div className="mt-1">
                    <UserAvatarWithCosmetics user={admirer} size="md" nowMs={nowMs} />
                  </div>

                  <div className="space-y-0.5 w-full min-w-0">
                    <div className="text-xs font-bold text-[#FAFAFA] truncate">
                      {admirer.name}, {admirer.age}
                    </div>
                    <div className="text-[10px] text-[#A1A1AA] truncate">
                      {admirer.department}
                    </div>
                    <div className="flex justify-center pt-0.5">
                      <UserBadges user={admirer} size="xs" nowMs={nowMs} />
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={async () => {
                      setBusyLikeId(admirer.id);
                      try {
                        await onAcceptLike(admirer);
                      } finally {
                        setBusyLikeId(null);
                      }
                    }}
                    className="w-full rounded-xl bg-white/[0.08] hover:bg-white/[0.16] border border-white/15 py-1.5 font-mono text-[10px] font-bold text-zinc-100 transition disabled:opacity-50 inline-flex items-center justify-center gap-1"
                  >
                    <Heart className="w-3 h-3 text-[#CCFF00] fill-current" />
                    <span>{isBusy ? "..." : "Eşleş"}</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* EŞLEŞMELER & SOHBETLER */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#FAFAFA] flex items-center gap-1.5">
            <MessageCircle className="w-3.5 h-3.5 text-[#CCFF00]" />
            <span>SOHBETLER ({matchedProfiles.length})</span>
          </h2>
          <span className="font-mono text-[10px] text-[#71717A]">CANLI SENKRON</span>
        </div>

        {loadingMatches ? (
          <div className="space-y-2.5">
            {[1, 2, 3].map((k) => (
              <div
                key={k}
                className="rounded-2xl border border-white/10 bg-[#111114] p-3 flex items-center gap-3 animate-pulse"
              >
                <div className="w-12 h-12 rounded-full bg-white/10 shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-28 rounded bg-white/12" />
                  <div className="h-2.5 w-44 rounded bg-white/8" />
                </div>
              </div>
            ))}
          </div>
        ) : matchedProfiles.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-[#111114] p-6 text-center space-y-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#18181B] border border-white/10 flex items-center justify-center mx-auto text-[#CCFF00]">
              <Heart className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-black text-[#FAFAFA]">Henüz bir eşleşmen yok</h3>
              <p className="text-xs text-[#A1A1AA] max-w-64 mx-auto leading-relaxed">
                Keşfet&apos;te sağa kaydırdığın ve karşılıklı beğendiğin kampüs arkadaşların anında
                burada listelenir.
              </p>
            </div>
            <button
              type="button"
              onClick={onGoDiscover}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-[#CCFF00] px-5 py-2.5 text-xs font-black text-[#09090B] hover:brightness-105 transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Keşfet&apos;e Geç</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {matchedProfiles.map((person) => {
              const key = person.matchId || person.id;
              const msgs = messagesByChat[key] || [];
              const latestLocal = msgs[msgs.length - 1];
              const hasAnyMsg = Boolean(latestLocal || person.lastMessageText);
              const personPremium = hasPremiumPresence(person);
              const unread = person.unreadCount ?? 0;
              const previewText = latestLocal
                ? `${latestLocal.sender === "me" ? "Sen: " : ""}${latestLocal.text}`
                : person.lastMessageText
                  ? `${
                      currentUser && person.lastMessageSenderId === currentUser.id
                        ? "Sen: "
                        : ""
                    }${person.lastMessageText}`
                  : "Yeni eşleşme — ilk mesajı gönder";

              return (
                <button
                  key={person.id}
                  type="button"
                  onClick={() => onSelectChat(person)}
                  className={`w-full rounded-2xl border p-3 flex items-center gap-3.5 text-left active:scale-[0.99] transition ${
                    unread > 0
                      ? "border-[#CCFF00]/35 bg-[#151815] hover:bg-[#191D19]"
                      : "border-white/10 bg-[#121216] hover:border-white/22 hover:bg-[#16161C]"
                  }`}
                >
                  <UserAvatarWithCosmetics
                    user={person}
                    size="md"
                    imageOverride={person.slides[0]?.image}
                    showOnline
                    showBoostBadge
                    nowMs={nowMs}
                  />

                  <div className="flex-1 min-w-0 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                        <span
                          className={`text-sm font-black truncate ${
                            personPremium ? "kampo-name-shimmer" : "text-[#FAFAFA]"
                          }`}
                        >
                          {person.name}
                        </span>
                        <UserBadges user={person} size="xs" nowMs={nowMs} />
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {unread > 0 && (
                          <span className="min-w-4.5 h-4.5 px-1.5 rounded-full bg-[#CCFF00] font-mono text-[9.5px] font-black text-[#09090B] flex items-center justify-center tabular-nums shadow-[0_0_10px_rgba(204,255,0,0.4)]">
                            {unread}
                          </span>
                        )}
                        <span className="font-mono text-[11px] font-bold text-zinc-400 tabular-nums">
                          {person.matchScore}%
                        </span>
                      </div>
                    </div>

                    <p className="font-mono text-[10px] text-[#71717A] truncate">
                      {person.department}
                    </p>

                    <p
                      className={`text-xs truncate ${
                        unread > 0
                          ? "text-white font-semibold"
                          : hasAnyMsg
                            ? "text-[#A1A1AA]"
                            : "text-[#CCFF00] font-semibold"
                      }`}
                    >
                      {previewText}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
