"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { KampoLogo } from "./components/KampoLogo";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[Kampo Error Boundary]", error);
  }, [error]);

  return (
    <main className="min-h-dvh bg-[#07070A] text-[#FAFAFA] flex items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-[30px] border border-white/12 bg-[#121217] p-7 text-center space-y-5 shadow-[0_28px_80px_rgba(0,0,0,0.85)]">
        <div className="flex justify-center">
          <KampoLogo size={52} />
        </div>

        <div className="space-y-1.5">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#CCFF00]">
            SİNYAL KESİNTİSİ
          </span>
          <h1 className="text-xl font-black tracking-tight text-white">
            Frekans kısa süreliğine karıştı
          </h1>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Beklenmeyen bir teknik aksaklık oluştu. Sayfayı yenileyerek kampüs akışına kaldığın
            yerden dönebilirsin.
          </p>
        </div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={reset}
            className="w-full rounded-2xl bg-[#CCFF00] py-3 text-xs font-extrabold text-[#09090B] hover:brightness-105 transition inline-flex items-center justify-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Tekrar Dene</span>
          </button>

          <Link
            href="/"
            className="block w-full rounded-2xl border border-white/12 bg-white/[0.05] hover:bg-white/[0.1] py-2.5 text-xs font-semibold text-zinc-200 transition"
          >
            Ana Akışa Dön
          </Link>
        </div>
      </div>
    </main>
  );
}
