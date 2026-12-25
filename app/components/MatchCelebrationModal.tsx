"use client";

import React from "react";
import { Sparkles } from "lucide-react";
import { QUICK_OPENERS, type CampusProfile, type KampoUser } from "@/lib/types";
import { KampoLogo } from "./KampoLogo";
import {
  AmbientCardParticles,
  UserAvatarWithCosmetics,
  UserBadges,
} from "./UserAvatarWithCosmetics";

export function MatchCelebrationModal({
  currentUser,
  matchedUser,
  nowMs,
  onSendQuickOpener,
  onOpenChat,
  onClose,
}: {
  currentUser: KampoUser | null;
  matchedUser: CampusProfile | null;
  nowMs: number | null;
  onSendQuickOpener: (target: CampusProfile, opener: string) => void;
  onOpenChat: (target: CampusProfile) => void;
  onClose: () => void;
}) {
  if (!matchedUser) return null;

  return (
    <div className="absolute inset-0 z-50 bg-[#09090B]/96 backdrop-blur-2xl p-6 flex flex-col items-center justify-between text-center animate-modal-pop overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full bg-linear-to-tr from-[#CCFF00]/22 via-[#38BDF8]/18 to-transparent blur-3xl" />
      </div>

      <AmbientCardParticles active />

      <div className="relative z-10 pt-5 space-y-2">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#CCFF00]/45 bg-[#CCFF00]/12 px-3.5 py-1 font-mono text-[10px] font-black uppercase tracking-[0.2em] text-[#CCFF00]">
          <Sparkles className="w-3 h-3" />
          FREKANS EŞLEŞTİ
        </div>
        <h2 className="font-mono text-5xl font-black tracking-[-0.04em] text-[#FAFAFA] tabular-nums">
          {matchedUser.matchScore}%
        </h2>
        <p className="text-xs text-[#A1A1AA]">
          Sen ve{" "}
          <span className="kampo-name-shimmer font-extrabold">{matchedUser.name}</span>{" "}
          karşılıklı beğendiniz.
        </p>
        <div className="flex justify-center pt-0.5">
          <UserBadges user={matchedUser} size="xs" nowMs={nowMs} />
        </div>
      </div>

      <div className="relative z-10 flex items-center justify-center my-2">
        <div className="-mr-3">
          <UserAvatarWithCosmetics
            user={currentUser}
            size="xl"
            nowMs={nowMs}
            useLogoFallback
          />
        </div>
        <div className="z-30 ring-4 ring-[#09090B] rounded-[28%] shadow-2xl">
          <KampoLogo size={48} />
        </div>
        <div className="-ml-3">
          <UserAvatarWithCosmetics
            user={matchedUser}
            size="xl"
            imageOverride={matchedUser.slides[0]?.image}
            nowMs={nowMs}
          />
        </div>
      </div>

      <div className="relative z-10 w-full space-y-3 pb-2">
        <div className="space-y-1.5">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#71717A]">
            TEK DOKUNUŞLA BAŞLAT
          </p>
          <div className="flex flex-wrap justify-center gap-1.5">
            {QUICK_OPENERS.map((opener) => (
              <button
                key={opener}
                type="button"
                onClick={() => onSendQuickOpener(matchedUser, opener)}
                className="rounded-full border border-white/12 bg-[#111114] px-3 py-1.5 text-[11px] text-[#E4E4E7] hover:border-[#CCFF00]/60 hover:text-[#CCFF00] transition"
              >
                {opener}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenChat(matchedUser)}
          className="w-full rounded-2xl bg-[#CCFF00] py-3.5 text-sm font-black text-[#09090B] shadow-[0_12px_32px_rgba(204,255,0,0.25)] hover:brightness-105 transition"
        >
          Sohbete Geç
        </button>
        <button
          type="button"
          onClick={onClose}
          className="w-full py-2 text-xs font-semibold text-[#A1A1AA] hover:text-white transition"
        >
          Keşfetmeye devam et
        </button>
      </div>
    </div>
  );
}
