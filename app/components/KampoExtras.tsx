/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useState, useEffect, useRef } from "react";
import { Crown, Coins, Sparkles } from "lucide-react";
import { KampoShopModal, type ShopUser } from "./KampoShopModal";
import { getShopItem } from "@/lib/shop";
import {
  Shield,
  Camera,
  Trash2,
  FileText,
  Lock,
  Phone,
  Mail,
  Check,
  X,
  AlertTriangle,
  Users,
  Ban,
  RefreshCw,
  Save,
} from "lucide-react";

export interface KampoUser {
  id: string;
  email: string;
  university: string;
  faculty?: string | null;
  department?: string | null;
  name?: string | null;
  age?: number | null;
  bio?: string | null;
  role?: string;
  isBanned?: boolean;
  isPremium?: boolean;
  coins?: number;
  activeCrown?: string | null;
  activeFrame?: string | null;
  activeBadge?: string | null;
  ownedItems?: string[];
  boostedUntil?: string | null;
  intentMode?: string;
  hideSameDepartment?: boolean;
  interests?: string[];
  photos?: string[];
  recoveryGmail?: string | null;
  recoveryPhone?: string | null;
  mfaEnabled?: boolean;
  termsAcceptedAt?: string | null;
}

export function TermsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md max-h-[82vh] rounded-3xl border border-white/12 bg-[#120C0E] text-[#EDE3DD] flex flex-col overflow-hidden shadow-2xl">
        <div className="px-5 py-4 border-b border-white/8 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#FF6B4A]" />
            <h3 className="text-sm font-bold text-white">
              Kullanıcı Sözleşmesi & KVKK
            </h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-[#A39693] hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs leading-relaxed text-[#C2B5B0]">
          <section className="space-y-1">
            <h4 className="font-semibold text-white">1. Kampüs Doğrulaması</h4>
            <p>
              Kampo yalnızca geçerli <strong>.edu.tr</strong> uzantılı üniversite
              e-posta adresine sahip öğrencilere açıktır. Başkasına ait hesap
              kullanımı veya sahte kimlik oluşturma kalıcı olarak yasaklanır.
            </p>
          </section>

          <section className="space-y-1">
            <h4 className="font-semibold text-white">2. Topluluk Kuralları</h4>
            <p>
              Hakaret, taciz, kişisel veri ifşası (numara/adres paylaşımı), spam
              veya reklam içerikli notlar yöneticiler tarafından uyarısız silinir
              ve ilgili hesap askıya alınır.
            </p>
          </section>

          <section className="space-y-1">
            <h4 className="font-semibold text-white">
              3. Kişisel Verilerin Korunması (KVKK)
            </h4>
            <p>
              Üniversite e-postan yalnızca öğrencilik doğrulaması ve oturum
              güvenliği için işlenir. İsteğe bağlı olarak eklediğin kurtarma
              Gmail adresi ve telefon numarası diğer kullanıcılara asla
              gösterilmez.
            </p>
          </section>

          <section className="space-y-1">
            <h4 className="font-semibold text-white">4. Hesap Silme Hakkı</h4>
            <p>
              Profil &gt; Ayarlar bölümünden hesabını, profil fotoğraflarını,
              notlarını ve eşleşmelerini dilediğin zaman tek tıkla kalıcı olarak
              silebilirsin.
            </p>
          </section>
        </div>

        <div className="p-4 border-t border-white/8">
          <button
            onClick={onClose}
            className="w-full rounded-2xl bg-linear-to-r from-[#D91424] to-[#FF6B2B] py-2.5 text-xs font-semibold text-white"
          >
            Okudum, Anladım
          </button>
        </div>
      </div>
    </div>
  );
}

interface AdminData {
  stats: {
    userCount: number;
    noteCount: number;
    matchCount: number;
    openReportCount: number;
  };
  users: Array<{
    id: string;
    email: string;
    name: string | null;
    department: string | null;
    role: string;
    isBanned: boolean;
    recoveryGmail: string | null;
    recoveryPhone: string | null;
  }>;
  notes: Array<{
    id: string;
    spot: string;
    content: string;
    user: { name: string | null; email: string };
  }>;
  reports: Array<{
    id: string;
    targetType: string;
    targetId: string;
    reason: string;
    status: string;
    reporter: { name: string | null; email: string };
  }>;
}

export function AdminPanelModal({
  open,
  onClose,
  onNotesChanged,
}: {
  open: boolean;
  onClose: () => void;
  onNotesChanged?: () => void;
}) {
  const [data, setData] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState(false);
  const [subTab, setSubTab] = useState<"users" | "notes" | "reports">("users");
  const [err, setErr] = useState("");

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
    if (open) loadAdmin();
  }, [open]);

  const runAction = async (action: string, targetId: string) => {
    await fetch("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, targetId }),
    });
    await loadAdmin();
    if (action === "DELETE_NOTE" && onNotesChanged) onNotesChanged();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3">
      <div className="w-full max-w-lg max-h-[88vh] rounded-3xl border border-[#E51926]/30 bg-[#110B0D] text-white flex flex-col overflow-hidden shadow-2xl">
        <div className="px-5 py-4 border-b border-white/8 flex items-center justify-between bg-[#1A0E12]">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#FF4D3D]" />
            <span className="text-sm font-bold">Kampo Admin Paneli</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={loadAdmin}
              className="rounded-lg p-1.5 text-[#A39693] hover:text-white hover:bg-white/10"
              title="Yenile"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-[#A39693] hover:text-white hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto flex-1">
          {err && (
            <div className="rounded-xl bg-[#E51926]/15 border border-[#E51926]/40 p-3 text-xs text-[#FF8C7A]">
              {err}
            </div>
          )}

          {data && (
            <>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { label: "Öğrenci", val: data.stats.userCount },
                  { label: "Not", val: data.stats.noteCount },
                  { label: "Eşleşme", val: data.stats.matchCount },
                  { label: "Şikayet", val: data.stats.openReportCount },
                ].map((s) => (
                  <div
                    key={s.label}
                    className="rounded-2xl border border-white/8 bg-white/3 p-2.5 text-center"
                  >
                    <div className="text-base font-bold text-[#FF7A59]">{s.val}</div>
                    <div className="text-[10px] text-[#9E8F8B]">{s.label}</div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-white/4 p-1">
                {[
                  { id: "users" as const, label: `Üyeler (${data.users.length})` },
                  { id: "notes" as const, label: `Notlar (${data.notes.length})` },
                  { id: "reports" as const, label: `Raporlar (${data.reports.length})` },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setSubTab(t.id)}
                    className={`rounded-xl py-1.5 text-[11px] font-semibold transition ${
                      subTab === t.id
                        ? "bg-[#E51926] text-white"
                        : "text-[#A39693] hover:text-white"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {subTab === "users" && (
                <div className="space-y-2">
                  {data.users.map((u) => (
                    <div
                      key={u.id}
                      className="rounded-2xl border border-white/8 bg-white/2 p-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold flex items-center gap-1.5 truncate">
                          <span>{u.name || "İsimsiz"}</span>
                          {u.role === "ADMIN" && (
                            <span className="rounded bg-[#E51926]/25 px-1.5 py-0.5 text-[9px] text-[#FF8C7A]">
                              ADMIN
                            </span>
                          )}
                          {u.isBanned && (
                            <span className="rounded bg-red-600/30 px-1.5 py-0.5 text-[9px] text-red-300">
                              BANLI
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-[#9E8F8B] truncate">{u.email}</div>
                        {(u.recoveryGmail || u.recoveryPhone) && (
                          <div className="text-[10px] text-emerald-400/80 truncate">
                            Güvenlik: {u.recoveryGmail || ""} {u.recoveryPhone || ""}
                          </div>
                        )}
                      </div>
                      <div className="shrink-0 flex items-center gap-1 flex-wrap justify-end">
                        <span className="text-[10px] px-1.5 py-1 rounded-lg bg-amber-400/10 text-amber-300 font-bold">
                          {((u as unknown as { coins?: number }).coins ?? 0)} C
                        </span>
                        <button
                          onClick={() => runAction("TOGGLE_PREMIUM", u.id)}
                          className={`rounded-lg px-2 py-1 text-[10px] font-semibold border ${
                            (u as unknown as { isPremium?: boolean }).isPremium
                              ? "border-amber-400/60 bg-amber-400/20 text-amber-200"
                              : "border-white/15 bg-white/5 text-white/70 hover:text-white"
                          }`}
                          title="VIP Ver / Al"
                        >
                          {(u as unknown as { isPremium?: boolean }).isPremium ? "VIP ✓" : "VIP Ver"}
                        </button>
                        <button
                          onClick={() => runAction("ADD_COINS", u.id)}
                          className="rounded-lg px-2 py-1 text-[10px] font-semibold border border-amber-400/35 bg-amber-400/10 text-amber-300 hover:bg-amber-400/20"
                          title="+500 Coin Ekle"
                        >
                          +500 C
                        </button>
                        {u.role !== "ADMIN" && (
                          <>
                            <button
                              onClick={() => runAction("TOGGLE_BAN", u.id)}
                              className={`rounded-lg px-2 py-1 text-[10px] font-semibold flex items-center gap-1 border ${
                                u.isBanned
                                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                                  : "border-red-500/40 bg-red-500/15 text-red-300"
                              }`}
                            >
                              <Ban className="w-3 h-3" />
                              {u.isBanned ? "Aç" : "Ban"}
                            </button>
                            <button
                              onClick={() => {
                                if (window.confirm(`${u.name || u.email} hesabını kalıcı silmek istiyor musun?`)) {
                                  runAction("DELETE_USER", u.id);
                                }
                              }}
                              className="rounded-lg px-1.5 py-1 text-[10px] border border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/25"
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
                    <p className="text-center text-xs text-[#8E807C] py-4">Not yok.</p>
                  )}
                  {data.notes.map((n) => (
                    <div
                      key={n.id}
                      className="rounded-2xl border border-white/8 bg-white/2 p-3 flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-[10px] text-[#FF7A59]">
                          {n.spot} • {n.user.name || n.user.email}
                        </div>
                        <p className="text-xs text-[#EDE3DD] break-words">{n.content}</p>
                      </div>
                      <button
                        onClick={() => runAction("DELETE_NOTE", n.id)}
                        className="shrink-0 rounded-xl border border-red-500/35 bg-red-500/15 p-2 text-red-300 hover:bg-red-500/25"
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
                    <p className="text-center text-xs text-[#8E807C] py-4">
                      Açık şikayet yok.
                    </p>
                  )}
                  {data.reports.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-2xl border border-white/8 bg-white/2 p-3 flex items-start justify-between gap-2"
                    >
                      <div className="space-y-0.5">
                        <div className="text-[10px] text-[#FF7A59]">
                          {r.targetType} • {r.status}
                        </div>
                        <p className="text-xs text-white">{r.reason}</p>
                        <p className="text-[10px] text-[#8E807C]">
                          Bildiren: {r.reporter.email}
                        </p>
                      </div>
                      {r.status === "OPEN" && (
                        <button
                          onClick={() => runAction("RESOLVE_REPORT", r.id)}
                          className="shrink-0 rounded-xl bg-emerald-500/20 border border-emerald-500/40 px-2.5 py-1.5 text-[10px] font-semibold text-emerald-300"
                        >
                          Çözüldü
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
  );
}

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Dosya okunamadı"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Görsel yüklenemedi"));
      img.onload = () => {
        const maxDim = 480;
        let { width, height } = img;
        if (width > height && width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else if (height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas hatası"));
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function ProfileSettingsPanel({
  user,
  onUserUpdated,
  onOpenTerms,
  onOpenAdmin,
  onAccountDeleted,
}: {
  user: KampoUser;
  onUserUpdated: (u: KampoUser) => void;
  onOpenTerms: () => void;
  onOpenAdmin: () => void;
  onAccountDeleted: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(user.name || "");
  const [age, setAge] = useState(String(user.age || 20));
  const [department, setDepartment] = useState(user.department || "");
  const [bio, setBio] = useState(user.bio || "");
  const [intentMode, setIntentMode] = useState(user.intentMode || "DATING");
  const [recoveryGmail, setRecoveryGmail] = useState(user.recoveryGmail || "");
  const [recoveryPhone, setRecoveryPhone] = useState(user.recoveryPhone || "");
  const [mfaEnabled, setMfaEnabled] = useState(Boolean(user.mfaEnabled));
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(
    null
  );
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSaving(true);
    setStatusMsg(null);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photos: [dataUrl] }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Fotoğraf yüklenemedi.");
      onUserUpdated(json.user);
      setStatusMsg({ ok: true, text: "Profil fotoğrafın güncellendi." });
    } catch (err: unknown) {
      setStatusMsg({
        ok: false,
        text: err instanceof Error ? err.message : "Fotoğraf yüklenemedi.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          age: Number(age) || 20,
          department,
          bio,
          intentMode,
          recoveryGmail,
          recoveryPhone,
          mfaEnabled,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Bilgiler kaydedilemedi.");
      onUserUpdated(json.user);
      setStatusMsg({ ok: true, text: "Profil ve güvenlik ayarların kaydedildi." });
    } catch (err: unknown) {
      setStatusMsg({
        ok: false,
        text: err instanceof Error ? err.message : "Kaydedilemedi.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    setSaving(true);
    const res = await fetch("/api/profile", { method: "DELETE" });
    setSaving(false);
    if (res.ok) onAccountDeleted();
  };

  const avatar = user.photos?.[0];

  const [shopOpen, setShopOpen] = useState(false);
  const activeCrownItem = getShopItem(user.activeCrown);
  const activeFrameItem = getShopItem(user.activeFrame);
  const activeBadgeItem = getShopItem(user.activeBadge);

  return (
    <div className="space-y-4">
      {/* Kampo Mağaza & VIP */}
      <button
        type="button"
        onClick={() => setShopOpen(true)}
        className="w-full rounded-2xl border border-amber-400/45 bg-gradient-to-r from-amber-500/20 via-orange-500/15 to-rose-500/15 px-4 py-3 flex items-center justify-between hover:brightness-110 transition"
      >
        <div className="flex items-center gap-2.5 text-left">
          <span className="text-xl kampo-crown-float">👑</span>
          <div>
            <div className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
              <span>Kampo Mağaza & VIP</span>
              {activeBadgeItem && (
                <span className={`text-[9px] px-1.5 py-0.5 rounded-full ${activeBadgeItem.previewClass}`}>
                  {activeBadgeItem.icon}
                </span>
              )}
            </div>
            <div className="text-[10px] text-amber-100/75">
              {user.role === "ADMIN"
                ? "Admin Modu • Tüm taçlar, çerçeveler ve boost ücretsiz"
                : `Hareketli taçlar, çerçeveler & boost • ${user.coins ?? 0} Coin`}
            </div>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 border border-amber-400/40 px-2.5 py-1 text-[11px] font-bold text-amber-300">
          <Coins className="w-3.5 h-3.5" />
          {user.role === "ADMIN" ? "∞" : (user.coins ?? 0)}
        </span>
      </button>

      <KampoShopModal
        open={shopOpen}
        onClose={() => setShopOpen(false)}
        user={user as unknown as ShopUser}
        onUserUpdated={(updated) => onUserUpdated(updated as unknown as KampoUser)}
      />

      {user.role === "ADMIN" && (
        <button
          type="button"
          onClick={onOpenAdmin}
          className="w-full rounded-2xl border border-[#E51926]/45 bg-linear-to-r from-[#E51926]/20 via-[#FF5733]/15 to-[#FF8C42]/15 px-4 py-3 flex items-center justify-between hover:brightness-110 transition"
        >
          <div className="flex items-center gap-2.5 text-left">
            <Shield className="w-4 h-4 text-[#FF6B4A]" />
            <div>
              <div className="text-xs font-bold text-white">
                Admin Kontrol Paneli
              </div>
              <div className="text-[10px] text-[#C2B5B0]">
                Üyeler, not moderasyonu, şikayetler ve istatistikler
              </div>
            </div>
          </div>
          <Users className="w-4 h-4 text-[#FF8C73]" />
        </button>
      )}

      {/* Fotoğraf Yükleme */}
      <div className="rounded-2xl border border-white/8 bg-white/3 p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {avatar ? (
            <img
              src={avatar}
              alt="Profil"
              className="w-12 h-12 rounded-2xl object-cover border border-white/15"
            />
          ) : (
            <div className="w-12 h-12 rounded-2xl bg-white/6 border border-white/10 flex items-center justify-center text-[#8E807C]">
              <Camera className="w-5 h-5" />
            </div>
          )}
          <div>
            <div className="text-xs font-semibold text-white">Profil Fotoğrafı</div>
            <p className="text-[11px] text-[#9E8F8B]">
              Gerçek fotoğrafın Keşfet ve Nabız&apos;da görünür.
            </p>
          </div>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={handlePhotoUpload}
          className="hidden"
        />
        <button
          type="button"
          disabled={saving}
          onClick={() => fileRef.current?.click()}
          className="rounded-xl bg-white/10 hover:bg-white/15 px-3 py-2 text-[11px] font-semibold text-white transition"
        >
          {avatar ? "Değiştir" : "Yükle"}
        </button>
      </div>

      {/* Profil & Bio & Güvenlik Formu */}
      <form
        onSubmit={handleSaveDetails}
        className="rounded-2xl border border-white/8 bg-white/3 p-4 space-y-3.5"
      >
        <div className="text-xs font-semibold uppercase tracking-wider text-[#B8A9A4]">
          Profil Bilgileri & Açıklama
        </div>

        <div className="grid grid-cols-3 gap-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Adın"
            className="col-span-2 rounded-xl border border-white/10 bg-[#0A0708] px-3 py-2 text-xs text-white outline-none focus:border-[#E51926]"
          />
          <input
            type="number"
            min={17}
            max={35}
            value={age}
            onChange={(e) => setAge(e.target.value)}
            placeholder="Yaş"
            className="rounded-xl border border-white/10 bg-[#0A0708] px-3 py-2 text-xs text-white outline-none focus:border-[#E51926]"
          />
        </div>

        <input
          type="text"
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          placeholder="Bölümün (ör. Tıp Fakültesi - Dönem 2)"
          className="w-full rounded-xl border border-white/10 bg-[#0A0708] px-3 py-2 text-xs text-white outline-none focus:border-[#E51926]"
        />

        <div className="space-y-1">
          <textarea
            rows={3}
            maxLength={280}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Kendinden kısaca bahset (ilgi alanların, kahve/ders arkadaşlığı, hobilerin)..."
            className="w-full rounded-xl border border-white/10 bg-[#0A0708] px-3 py-2 text-xs text-white outline-none focus:border-[#E51926] resize-none"
          />
          <div className="text-right text-[10px] text-[#8E807C]">
            {bio.length}/280
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {[
            { id: "DATING", label: "Tanışma" },
            { id: "STUDY_COFFEE", label: "Kahve / Ders" },
            { id: "EVENT_BUDDY", label: "Etkinlik" },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setIntentMode(m.id)}
              className={`rounded-xl border py-2 text-[11px] font-medium transition ${
                intentMode === m.id
                  ? "border-[#E51926] bg-[#E51926]/20 text-white"
                  : "border-white/8 bg-white/2 text-[#9E8F8B]"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="pt-2 border-t border-white/8 space-y-2.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#B8A9A4] flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[#FF6B4A]" />
            Hesap Güvenliği & Kurtarma
          </div>
          <p className="text-[11px] text-[#9E8F8B]">
            Okul mailine erişemezsen hesabını kurtarmak için Gmail veya telefonunu
            bağla. Diğer üyelere görünmez.
          </p>

          <div className="relative">
            <Mail className="w-3.5 h-3.5 text-[#8E807C] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              value={recoveryGmail}
              onChange={(e) => setRecoveryGmail(e.target.value)}
              placeholder="Kurtarma Gmail (ornek@gmail.com)"
              className="w-full rounded-xl border border-white/10 bg-[#0A0708] pl-9 pr-3 py-2 text-xs text-white outline-none focus:border-[#E51926]"
            />
          </div>

          <div className="relative">
            <Phone className="w-3.5 h-3.5 text-[#8E807C] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="tel"
              value={recoveryPhone}
              onChange={(e) => setRecoveryPhone(e.target.value)}
              placeholder="Kurtarma Telefon (05XX XXX XX XX)"
              className="w-full rounded-xl border border-white/10 bg-[#0A0708] pl-9 pr-3 py-2 text-xs text-white outline-none focus:border-[#E51926]"
            />
          </div>

          <label className="flex items-center justify-between text-xs text-[#C2B5B0] pt-1 cursor-pointer">
            <span>Ekstra giriş güvenliği (2FA kurtarma koruması)</span>
            <input
              type="checkbox"
              checked={mfaEnabled}
              onChange={(e) => setMfaEnabled(e.target.checked)}
              className="accent-[#E51926] w-4 h-4"
            />
          </label>
        </div>

        {statusMsg && (
          <div
            className={`rounded-xl px-3 py-2 text-xs flex items-center gap-1.5 ${
              statusMsg.ok
                ? "bg-emerald-500/15 border border-emerald-500/35 text-emerald-300"
                : "bg-[#E51926]/15 border border-[#E51926]/35 text-[#FF8C7A]"
            }`}
          >
            {statusMsg.ok ? (
              <Check className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{statusMsg.text}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-xl bg-linear-to-r from-[#D91424] to-[#FF6B2B] py-2.5 text-xs font-semibold text-white flex items-center justify-center gap-1.5 disabled:opacity-50"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? "Kaydediliyor..." : "Değişiklikleri Kaydet"}</span>
        </button>
      </form>

      {/* Sözleşme ve Hesap Silme */}
      <div className="rounded-2xl border border-white/8 bg-white/3 p-3.5 space-y-2">
        <button
          type="button"
          onClick={onOpenTerms}
          className="w-full flex items-center justify-between text-xs text-[#C2B5B0] hover:text-white py-1"
        >
          <span className="flex items-center gap-2">
            <FileText className="w-3.5 h-3.5 text-[#FF7A59]" />
            Kullanıcı Sözleşmesi, Topluluk Kuralları & KVKK
          </span>
          <span className="text-[10px] text-[#8E807C]">Görüntüle</span>
        </button>

        <div className="border-t border-white/8 pt-2">
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="w-full flex items-center gap-2 text-xs text-red-400/80 hover:text-red-300 py-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hesabımı Kalıcı Olarak Sil</span>
            </button>
          ) : (
            <div className="space-y-2 pt-1">
              <p className="text-[11px] text-red-300">
                Tüm profilin, notların ve eşleşmelerin geri dönüşümsüz silinecek.
                Emin misin?
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleDeleteAccount}
                  disabled={saving}
                  className="flex-1 rounded-xl bg-red-600 py-2 text-[11px] font-semibold text-white"
                >
                  Evet, Sil
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="flex-1 rounded-xl border border-white/10 py-2 text-[11px] text-[#C2B5B0]"
                >
                  Vazgeç
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
