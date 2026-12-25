import React from "react";
import Link from "next/link";
import { KampoLogo } from "./components/KampoLogo";

export default function NotFoundPage() {
  return (
    <main className="min-h-dvh bg-[#07070A] text-[#FAFAFA] flex items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-[30px] border border-white/12 bg-[#121217] p-7 text-center space-y-5 shadow-[0_28px_80px_rgba(0,0,0,0.85)]">
        <div className="flex justify-center">
          <KampoLogo size={52} />
        </div>

        <div className="space-y-1.5">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#CCFF00]">
            404 {"//"} HARİTA DIŞI
          </span>
          <h1 className="text-xl font-black tracking-tight text-white">
            Bu köşe kampüs haritasında yok
          </h1>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Aradığın bağlantı taşınmış veya kaldırılmış olabilir. Keşfet akışına dönüp kampüse
            katılabilirsin.
          </p>
        </div>

        <Link
          href="/"
          className="block w-full rounded-2xl bg-[#CCFF00] py-3 text-xs font-extrabold text-[#09090B] hover:brightness-105 transition"
        >
          Kampüse Dön →
        </Link>
      </div>
    </main>
  );
}
