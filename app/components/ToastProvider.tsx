"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { AlertTriangle, Check, Flag, Info, Sparkles, X } from "lucide-react";
import { REPORT_REASON_PRESETS } from "@/lib/types";

export type ToastVariant = "success" | "error" | "info" | "vip";

interface ToastItem {
  id: number;
  variant: ToastVariant;
  message: string;
}

interface ToastContextValue {
  show: (message: string, variant?: ToastVariant) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
  vip: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const seqRef = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const show = useCallback(
    (message: string, variant: ToastVariant = "info") => {
      seqRef.current += 1;
      const id = seqRef.current;
      setToasts((prev) => [...prev.slice(-2), { id, variant, message }]);
      setTimeout(() => {
        dismiss(id);
      }, 3300);
    },
    [dismiss]
  );

  const api = useMemo<ToastContextValue>(
    () => ({
      show,
      success: (msg) => show(msg, "success"),
      error: (msg) => show(msg, "error"),
      info: (msg) => show(msg, "info"),
      vip: (msg) => show(msg, "vip"),
    }),
    [show]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed top-4 inset-x-0 z-[95] flex flex-col items-center gap-2 px-4"
      >
        {toasts.map((t) => {
          const styleMap: Record<ToastVariant, string> = {
            success:
              "border-[#CCFF00]/45 bg-[#111114]/95 text-[#FAFAFA] shadow-[0_14px_38px_rgba(204,255,0,0.16)]",
            error:
              "border-rose-500/45 bg-[#160F12]/95 text-rose-100 shadow-[0_14px_38px_rgba(244,63,94,0.22)]",
            info:
              "border-white/12 bg-[#111114]/95 text-[#FAFAFA] shadow-[0_14px_38px_rgba(0,0,0,0.7)]",
            vip:
              "border-[#38BDF8]/50 bg-[#0F161D]/95 text-[#FAFAFA] shadow-[0_14px_38px_rgba(56,189,248,0.22)]",
          };
          return (
            <div
              key={t.id}
              onClick={() => dismiss(t.id)}
              className={`pointer-events-auto animate-toast-in max-w-sm w-full rounded-2xl border backdrop-blur-xl px-3.5 py-2.5 flex items-center gap-2.5 cursor-pointer ${styleMap[t.variant]}`}
            >
              <span className="shrink-0">
                {t.variant === "success" && <Check className="w-4 h-4 text-[#CCFF00]" />}
                {t.variant === "error" && <AlertTriangle className="w-4 h-4 text-rose-400" />}
                {t.variant === "info" && <Info className="w-4 h-4 text-[#A1A1AA]" />}
                {t.variant === "vip" && <Sparkles className="w-4 h-4 text-[#38BDF8]" />}
              </span>
              <p className="text-xs font-medium leading-snug flex-1">{t.message}</p>
              <X className="w-3.5 h-3.5 opacity-55 hover:opacity-100 shrink-0" />
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return ctx;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = "Onayla",
  cancelLabel = "Vazgeç",
  danger = true,
  busy = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[85] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-3xl border border-white/12 bg-[#111114] p-5 text-[#FAFAFA] shadow-[0_28px_80px_rgba(0,0,0,0.88)] space-y-4 animate-modal-pop"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-2xl flex items-center justify-center ${
                danger
                  ? "bg-rose-500/15 border border-rose-500/40 text-rose-400"
                  : "bg-[#CCFF00]/12 border border-[#CCFF00]/40 text-[#CCFF00]"
              }`}
            >
              <AlertTriangle className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold tracking-tight">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-[#A1A1AA] hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[#A1A1AA] leading-relaxed">{description}</p>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="rounded-2xl border border-white/10 bg-[#18181B] py-2.5 text-xs font-semibold text-[#A1A1AA] hover:text-white hover:bg-white/[0.08] transition"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`rounded-2xl py-2.5 text-xs font-bold transition disabled:opacity-50 ${
              danger
                ? "bg-rose-500 text-white hover:bg-rose-400"
                : "bg-[#CCFF00] text-[#09090B] hover:brightness-105"
            }`}
          >
            {busy ? "İşleniyor..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ReportModal({
  target,
  onClose,
}: {
  target: { type: "NOTE" | "USER" | "MESSAGE"; id: string; label?: string } | null;
  onClose: () => void;
}) {
  const toast = useToast();
  const [selectedPreset, setSelectedPreset] = useState(REPORT_REASON_PRESETS[0]);
  const [extraNote, setExtraNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!target) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!target) return;
    const reason = extraNote.trim()
      ? `${selectedPreset} — ${extraNote.trim()}`
      : selectedPreset;

    setSubmitting(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType: target.type,
          targetId: target.id,
          reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Bildirim gönderilemedi.");
      } else {
        toast.success("Bildirimin Kampo moderasyon ekibine iletildi.");
        setExtraNote("");
        onClose();
      }
    } catch {
      toast.error("Bağlantı hatası oluştu.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[85] bg-black/82 backdrop-blur-md flex items-center justify-center p-4"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-3xl border border-white/12 bg-[#111114] p-5 text-[#FAFAFA] shadow-[0_28px_80px_rgba(0,0,0,0.88)] space-y-4 animate-modal-pop"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-2xl bg-white/[0.06] border border-white/12 flex items-center justify-center text-[#CCFF00]">
              <Flag className="w-3.5 h-3.5" />
            </div>
            <div>
              <h3 className="text-sm font-bold tracking-tight">İçeriği Bildir</h3>
              {target.label && (
                <p className="text-[11px] text-[#A1A1AA] truncate max-w-56">{target.label}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-[#A1A1AA] hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-1.5">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#A1A1AA]">
            BİLDİRİM SEBEBİ
          </p>
          <div className="space-y-1.5">
            {REPORT_REASON_PRESETS.map((preset) => {
              const active = selectedPreset === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setSelectedPreset(preset)}
                  className={`w-full text-left rounded-xl border px-3 py-2 text-xs font-medium transition ${
                    active
                      ? "border-[#CCFF00] bg-[#CCFF00]/12 text-[#FAFAFA]"
                      : "border-white/8 bg-[#18181B] text-[#A1A1AA] hover:text-white"
                  }`}
                >
                  {preset}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-[11px] text-[#A1A1AA]">Ek not (isteğe bağlı)</label>
          <textarea
            rows={2}
            maxLength={160}
            value={extraNote}
            onChange={(e) => setExtraNote(e.target.value)}
            placeholder="Kısaca detay ekleyebilirsin..."
            className="w-full rounded-xl border border-white/10 bg-[#09090B] px-3 py-2 text-xs text-white placeholder:text-[#71717A] outline-none focus:border-[#CCFF00] resize-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border border-white/10 bg-[#18181B] py-2.5 text-xs font-semibold text-[#A1A1AA] hover:text-white transition"
          >
            Vazgeç
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-2xl bg-[#CCFF00] py-2.5 text-xs font-black text-[#09090B] hover:brightness-105 transition disabled:opacity-50"
          >
            {submitting ? "Gönderiliyor..." : "Bildirimi Gönder"}
          </button>
        </div>
      </form>
    </div>
  );
}
