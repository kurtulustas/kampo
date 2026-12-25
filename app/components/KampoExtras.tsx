"use client";

import React, { useEffect, useState } from "react";
import {
  Ban,
  Check,
  FileText,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  X,
} from "lucide-react";
import type { AdminDashboardData, AdminUserItem, KampoUser } from "@/lib/types";
import { ConfirmModal, useToast } from "./ToastProvider";
import {
  BadgeVectorIcon,
  UserAvatarWithCosmetics,
  UserBadges,
} from "./UserAvatarWithCosmetics";

export type { KampoUser };

export function TermsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-70 bg-[#040407]/78 backdrop-blur-xl flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[84vh] rounded-3xl border border-white/12 bg-[#111114] text-[#FAFAFA] flex flex-col overflow-hidden shadow-[0_28px_80px_rgba(0,0,0,0.9)] animate-modal-pop"
      >
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between bg-[#18181B]">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#CCFF00]" />
            <h3 className="text-sm font-black tracking-tight text-[#FAFAFA]">
              Kullanıcı Sözleşmesi & KVKK Aydınlatma
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-[#A1A1AA] hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs leading-relaxed text-[#A1A1AA]">
          <section className="space-y-1">
            <h4 className="font-bold text-[#FAFAFA]">1. Kampüs Öğrenci Doğrulaması</h4>
            <p>
              Kampo yalnızca geçerli <strong className="text-[#FAFAFA]">.edu.tr</strong> uzantılı
              üniversite e-posta adresine sahip öğrencilere açıktır. Başkasına ait hesap kullanımı
              veya sahte profil oluşturulması kalıcı olarak engellenir.
            </p>
          </section>

          <section className="space-y-1">
            <h4 className="font-bold text-[#FAFAFA]">2. Topluluk Kuralları & Moderasyon</h4>
            <p>
              Hakaret, taciz, izinsiz kişisel veri paylaşımı (telefon numarası veya açık adres
              ifşası), spam veya ticari reklam içerikli kampüs notları ve mesajlar moderasyon ekibi
              tarafından uyarısız kaldırılır ve ilgili hesap askıya alınır.
            </p>
          </section>

          <section className="space-y-1">
            <h4 className="font-bold text-[#FAFAFA]">3. Kişisel Verilerin Korunması (KVKK)</h4>
            <p>
              Üniversite e-posta adresin yalnızca öğrencilik doğrulaması ve oturum güvenliği için
              işlenir. İsteğe bağlı eklediğin kurtarma Gmail adresi ve cep telefonu numarası diğer
              üyelere hiçbir koşulda gösterilmez.
            </p>
          </section>

          <section className="space-y-1">
            <h4 className="font-bold text-[#FAFAFA]">4. Hesap ve Veri Silme Hakkı</h4>
            <p>
              Profil sekmesinin en altındaki &ldquo;Hesabı Sil&rdquo; seçeneğiyle tüm profilini,
              fotoğraflarını, notlarını ve eşleşmelerini dilediğin an tek dokunuşla kalıcı olarak
              silebilirsin.
            </p>
          </section>
        </div>

        <div className="p-4 border-t border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-2xl bg-[#CCFF00] py-2.5 text-xs font-black text-[#09090B] hover:brightness-105 transition"
          >
            Okudum, Anladım
          </button>
        </div>
      </div>
    </div>
  );
}

export function AdminPanelModal({
  open,
  onClose,
  onNotesChanged,
  onCurrentUserRefresh,
}: {
  open: boolean;
  onClose: () => void;
  onNotesChanged?: () => void;
  onCurrentUserRefresh?: () => void;
}) {
  if (!open) return null;
  return (
    <AdminPanelDialog
      onClose={onClose}
      onNotesChanged={onNotesChanged}
      onCurrentUserRefresh={onCurrentUserRefresh}
    />
  );
}

function AdminPanelDialog({
  onClose,
  onNotesChanged,
  onCurrentUserRefresh,
}: {
  onClose: () => void;
  onNotesChanged?: () => void;
  onCurrentUserRefresh?: () => void;
}) {
  const toast = useToast();
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [subTab, setSubTab] = useState<"users" | "notes" | "reports">("users");
  const [searchQuery, setSearchQuery] = useState("");
  const [err, setErr] = useState("");
  const [userToDelete, setUserToDelete] = useState<AdminUserItem | null>(null);
  const [busyAction, setBusyAction] = useState(false);

  const loadAdmin = async () => {
    setLoading(true);
    setErr("");
    try {
      const res = await fetch("/api/admin");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Admin verisi alınamadı.");
      setData(json);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Hata oluştu.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    async function initialLoad() {
      try {
        const res = await fetch("/api/admin");
        const json = await res.json();
        if (!active) return;
        if (!res.ok) {
          setErr(json.error || "Admin verisi alınamadı.");
        } else {
          setData(json);
        }
      } catch (e: unknown) {
        if (active) {
          setErr(e instanceof Error ? e.message : "Hata oluştu.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    initialLoad();
    return () => {
      active = false;
    };
  }, []);

  const runAction = async (action: string, targetId: string, successText?: string) => {
    setBusyAction(true);
    try {
      const res = await fetch("/api/admin", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, targetId }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "İşlem başarısız.");
        return;
      }
      if (successText) {
        toast.success(successText);
      }
      await loadAdmin();
      if (action === "DELETE_NOTE" && onNotesChanged) onNotesChanged();
      if ((action === "TOGGLE_PREMIUM" || action === "ADD_COINS") && onCurrentUserRefresh) {
        onCurrentUserRefresh();
      }
    } catch {
      toast.error("Sunucu hatası oluştu.");
    } finally {
      setBusyAction(false);
    }
  };

  const filteredUsers =
    data?.users.filter((u) => {
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        u.email.toLowerCase().includes(q) ||
        (u.name || "").toLowerCase().includes(q) ||
        (u.department || "").toLowerCase().includes(q)
      );
    }) || [];

  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 z-60 bg-[#040407]/78 backdrop-blur-xl flex items-center justify-center p-3"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none fixed w-120 h-120 rounded-full bg-sky-500/10 blur-3xl"
        />
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-lg max-h-[88vh] rounded-[30px] border border-white/12 bg-[#0E0E13]/98 text-[#FAFAFA] flex flex-col overflow-hidden shadow-[0_32px_100px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(255,255,255,0.08)] animate-modal-pop"
        >
          <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between bg-[#111114]">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#38BDF8]" />
              <span className="text-sm font-black tracking-tight">
                KAMPO ADMIN KOMUTA PANELİ
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={loadAdmin}
                className="rounded-xl p-1.5 text-[#A1A1AA] hover:text-white hover:bg-white/10 transition"
                title="Yenile"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl p-1.5 text-[#A1A1AA] hover:text-white hover:bg-white/10 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="p-4 space-y-4 overflow-y-auto flex-1">
            {err && (
              <div className="rounded-2xl bg-rose-500/15 border border-rose-500/40 p-3 text-xs text-rose-200">
                {err}
              </div>
            )}

            {loading && !data && (
              <div className="space-y-3 animate-pulse">
                <div className="grid grid-cols-4 gap-2">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-14 rounded-2xl bg-[#18181B]" />
                  ))}
                </div>
                <div className="h-20 rounded-2xl bg-[#18181B]" />
                <div className="h-20 rounded-2xl bg-[#18181B]" />
              </div>
            )}

            {data && (
              <>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { label: "ÖĞRENCİ", val: data.stats.userCount },
                    { label: "NOT", val: data.stats.noteCount },
                    { label: "EŞLEŞME", val: data.stats.matchCount },
                    { label: "RAPOR", val: data.stats.openReportCount },
                  ].map((s) => (
                    <div
                      key={s.label}
                      className="rounded-2xl border border-white/10 bg-[#111114] p-2.5 text-center"
                    >
                      <div className="font-mono text-base font-black text-[#CCFF00] tabular-nums">
                        {s.val}
                      </div>
                      <div className="font-mono text-[9px] tracking-wider text-[#A1A1AA]">
                        {s.label}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#111114] border border-white/8 p-1">
                  {[
                    { id: "users" as const, label: `Üyeler (${data.users.length})` },
                    { id: "notes" as const, label: `Notlar (${data.notes.length})` },
                    { id: "reports" as const, label: `Raporlar (${data.reports.length})` },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSubTab(t.id)}
                      className={`rounded-xl py-1.5 text-[11px] font-semibold transition ${
                        subTab === t.id
                          ? "bg-white/[0.11] text-white border border-white/14 shadow-sm"
                          : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {subTab === "users" && (
                  <div className="space-y-2.5">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="İsim, bölüm veya .edu.tr e-posta ara..."
                        className="w-full rounded-xl border border-white/10 bg-[#09090B] pl-8.5 pr-3 py-2 text-xs text-white placeholder:text-[#71717A] outline-none focus:border-[#CCFF00]"
                      />
                    </div>

                    {filteredUsers.map((u) => (
                      <div
                        key={u.id}
                        className="rounded-2xl border border-white/10 bg-[#111114] p-3 flex items-center justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <UserAvatarWithCosmetics user={u} size="xs" />
                          <div className="min-w-0">
                            <div className="text-xs font-bold flex items-center gap-1.5 flex-wrap">
                              <span className="truncate">{u.name || "İsimsiz"}</span>
                              <UserBadges user={u} size="xs" />
                              {u.isBanned && (
                                <span className="rounded bg-rose-500/25 px-1.5 py-0.5 font-mono text-[9px] font-bold text-rose-300">
                                  BANLI
                                </span>
                              )}
                            </div>
                            <div className="font-mono text-[10px] text-[#71717A] truncate">
                              {u.email}
                            </div>
                            {(u.recoveryGmail || u.recoveryPhone) && (
                              <div className="font-mono text-[10px] text-[#38BDF8] truncate">
                                Kurtarma: {u.recoveryGmail || ""} {u.recoveryPhone || ""}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="shrink-0 flex items-center gap-1 flex-wrap justify-end">
                          <span className="font-mono text-[10px] px-1.5 py-1 rounded-lg bg-[#18181B] border border-white/8 text-[#CCFF00] font-bold tabular-nums">
                            {u.coins} C
                          </span>

                          <button
                            type="button"
                            disabled={busyAction}
                            onClick={() =>
                              runAction(
                                "TOGGLE_PREMIUM",
                                u.id,
                                u.isPremium ? "VIP üyelik kaldırıldı." : "VIP üyelik tanımlandı."
                              )
                            }
                            className={`rounded-lg px-2 py-1 font-mono text-[10px] font-bold border transition ${
                              u.isPremium
                                ? "border-[#CCFF00]/60 bg-[#CCFF00]/15 text-[#CCFF00]"
                                : "border-white/12 bg-[#18181B] text-[#A1A1AA] hover:text-white"
                            }`}
                            title="VIP Ver / Al"
                          >
                            {u.isPremium ? "VIP ✓" : "VIP VER"}
                          </button>

                          <button
                            type="button"
                            disabled={busyAction}
                            onClick={() =>
                              runAction("ADD_COINS", u.id, "+500 Kampo Coin eklendi.")
                            }
                            className="rounded-lg px-2 py-1 font-mono text-[10px] font-bold border border-[#38BDF8]/40 bg-[#38BDF8]/12 text-[#38BDF8] hover:bg-[#38BDF8]/22 transition"
                            title="+500 Coin Ekle"
                          >
                            +500 C
                          </button>

                          {u.role !== "ADMIN" && (
                            <>
                              <button
                                type="button"
                                disabled={busyAction}
                                onClick={() =>
                                  runAction(
                                    "TOGGLE_BAN",
                                    u.id,
                                    u.isBanned ? "Hesap engeli kaldırıldı." : "Hesap askıya alındı."
                                  )
                                }
                                className={`rounded-lg px-2 py-1 font-mono text-[10px] font-bold flex items-center gap-1 border transition ${
                                  u.isBanned
                                    ? "border-[#CCFF00]/45 bg-[#CCFF00]/12 text-[#CCFF00]"
                                    : "border-rose-500/40 bg-rose-500/12 text-rose-300"
                                }`}
                              >
                                <Ban className="w-3 h-3" />
                                {u.isBanned ? "AÇ" : "BAN"}
                              </button>
                              <button
                                type="button"
                                disabled={busyAction}
                                onClick={() => setUserToDelete(u)}
                                className="rounded-lg px-1.5 py-1 text-[10px] border border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/25 transition"
                                title="Hesabı Kalıcı Sil"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {subTab === "notes" && (
                  <div className="space-y-2">
                    {data.notes.length === 0 && (
                      <p className="text-center text-xs text-[#71717A] py-6">
                        Henüz kampüs notu bulunmuyor.
                      </p>
                    )}
                    {data.notes.map((n) => (
                      <div
                        key={n.id}
                        className={`rounded-2xl border p-3 flex items-start justify-between gap-2.5 ${
                          n.isGolden
                            ? "border-[#CCFF00]/45 bg-[#CCFF00]/[0.06]"
                            : "border-white/10 bg-[#111114]"
                        }`}
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="font-mono text-[10px] text-[#CCFF00] flex items-center gap-1.5 flex-wrap">
                            {n.isGolden && (
                              <span className="inline-flex items-center gap-0.5 rounded bg-[#CCFF00] text-[#09090B] px-1.5 py-0.5 text-[8px] font-black">
                                <BadgeVectorIcon badgeId="vip" className="w-2 h-2" /> ALTIN
                              </span>
                            )}
                            <span className="font-bold">{n.spot}</span>
                            <span className="text-[#71717A]">
                              • {n.user.name || n.user.email}
                            </span>
                          </div>
                          <p className="text-xs text-[#E4E4E7] break-words">{n.content}</p>
                        </div>
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={() => runAction("DELETE_NOTE", n.id, "Not silindi.")}
                          className="shrink-0 rounded-xl border border-rose-500/35 bg-rose-500/12 p-2 text-rose-300 hover:bg-rose-500/25 transition"
                          title="Notu Sil"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {subTab === "reports" && (
                  <div className="space-y-2">
                    {data.reports.length === 0 && (
                      <p className="text-center text-xs text-[#71717A] py-6">
                        Açık şikayet veya bildirim yok.
                      </p>
                    )}
                    {data.reports.map((r) => (
                      <div
                        key={r.id}
                        className="rounded-2xl border border-white/10 bg-[#111114] p-3 flex items-start justify-between gap-2.5"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <div className="font-mono text-[10px] font-bold text-[#38BDF8]">
                            {r.targetType} {"//"}{" "}
                            <span
                              className={
                                r.status === "OPEN" ? "text-[#CCFF00]" : "text-[#A1A1AA]"
                              }
                            >
                              {r.status}
                            </span>
                          </div>
                          <p className="text-xs text-[#FAFAFA] break-words">{r.reason}</p>
                          <p className="font-mono text-[10px] text-[#71717A]">
                            Bildiren: {r.reporter.name || r.reporter.email}
                          </p>
                        </div>
                        {r.status === "OPEN" && (
                          <button
                            type="button"
                            disabled={busyAction}
                            onClick={() =>
                              runAction("RESOLVE_REPORT", r.id, "Rapor çözüldü olarak işaretlendi.")
                            }
                            className="shrink-0 rounded-xl bg-emerald-500/15 border border-emerald-400/40 px-2.5 py-1.5 font-mono text-[10px] font-bold text-emerald-300 hover:bg-emerald-500/25 inline-flex items-center gap-1 transition"
                          >
                            <Check className="w-3 h-3" />
                            <span>ÇÖZÜLDÜ</span>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(userToDelete)}
        title="Kullanıcı Hesabını Kalıcı Sil"
        description={
          userToDelete
            ? `${userToDelete.name || userToDelete.email} (${userToDelete.email}) hesabını ve tüm ilişkili verilerini kalıcı olarak silmek istediğine emin misin?`
            : ""
        }
        confirmLabel="Kalıcı Olarak Sil"
        busy={busyAction}
        onConfirm={async () => {
          if (!userToDelete) return;
          const targetId = userToDelete.id;
          await runAction("DELETE_USER", targetId, "Kullanıcı hesabı kalıcı olarak silindi.");
          setUserToDelete(null);
        }}
        onClose={() => setUserToDelete(null)}
      />
    </>
  );
}
