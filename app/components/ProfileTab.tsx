/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useRef, useState } from "react";
import {
  Camera,
  Check,
  ChevronDown,
  Coins,
  Copy,
  EyeOff,
  FileText,
  Gift,
  Lock,
  LogOut,
  Mail,
  Phone,
  Plus,
  Save,
  Share2,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  ALL_INTERESTS,
  INTENT_META,
  PROMPT_OPTIONS,
  calculateProfileCompletion,
  isIntentMode,
  type GrowthStatus,
  type IntentMode,
  type KampoUser,
} from "@/lib/types";
import { compressImageFile } from "@/lib/image";
import { getShopItem } from "@/lib/shop";
import { KampoLogo } from "./KampoLogo";
import { ConfirmModal, useToast } from "./ToastProvider";
import {
  AmbientCardParticles,
  BadgeVectorIcon,
  UserAvatarWithCosmetics,
  UserBadges,
  hasPremiumPresence,
  isBoostActive,
} from "./UserAvatarWithCosmetics";

export function ProfileTab({
  user,
  universityCode,
  nowMs,
  growth,
  claimingDaily,
  onClaimDailyReward,
  onCopyInviteLink,
  onShareInviteLink,
  onUserUpdated,
  onOpenShop,
  onOpenTerms,
  onOpenAdmin,
  onLogout,
  onAccountDeleted,
  onRequireLogin,
  onPrivacyChanged,
}: {
  user: KampoUser | null;
  universityCode: string;
  nowMs: number | null;
  growth: GrowthStatus | null;
  claimingDaily: boolean;
  onClaimDailyReward: () => void;
  onCopyInviteLink: () => void;
  onShareInviteLink: () => void;
  onUserUpdated: (updated: KampoUser) => void;
  onOpenShop: (initialTab?: "crown" | "coins") => void;
  onOpenTerms: () => void;
  onOpenAdmin: () => void;
  onLogout: () => void;
  onAccountDeleted: () => void;
  onRequireLogin: () => void;
  onPrivacyChanged: () => void;
}) {
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(user?.name || "");
  const [age, setAge] = useState(String(user?.age || 20));
  const [faculty, setFaculty] = useState(user?.faculty || "");
  const [department, setDepartment] = useState(user?.department || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [promptQuestion, setPromptQuestion] = useState(
    user?.promptQuestion || PROMPT_OPTIONS[0]
  );
  const [promptAnswer, setPromptAnswer] = useState(user?.promptAnswer || "");
  const [recoveryGmail, setRecoveryGmail] = useState(user?.recoveryGmail || "");
  const [recoveryPhone, setRecoveryPhone] = useState(user?.recoveryPhone || "");
  const [mfaEnabled, setMfaEnabled] = useState(Boolean(user?.mfaEnabled));

  const [openDrawer, setOpenDrawer] = useState<"identity" | "security" | null>(null);
  const [savingForm, setSavingForm] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [savingQuick, setSavingQuick] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  if (!user) {
    return (
      <div className="flex-1 p-5 flex flex-col items-center justify-center text-center space-y-4 animate-tab-fade">
        <KampoLogo size={54} />
        <div className="space-y-1.5 max-w-68">
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#CCFF00]">
            KAMPÜS KİMLİĞİ
          </span>
          <h2 className="text-lg font-black tracking-tight text-[#FAFAFA]">
            Kampüs Kartını Oluştur
          </h2>
          <p className="text-xs text-[#A1A1AA] leading-relaxed">
            Bento profilini kurmak, özel SVG dekorasyonlar kuşanmak ve eşleşmek için .edu.tr
            öğrenci e-postanla giriş yap.
          </p>
        </div>
        <button
          type="button"
          onClick={onRequireLogin}
          className="rounded-2xl bg-[#CCFF00] px-6 py-3 text-xs font-black text-[#09090B] hover:brightness-105 transition"
        >
          .edu.tr ile Giriş Yap
        </button>
      </div>
    );
  }

  const currentUser = user;
  const completion = calculateProfileCompletion(currentUser);
  const nextMissing = completion.items.find((i) => !i.done);
  const boosted = isBoostActive(currentUser.boostedUntil, nowMs);
  const premiumLook = hasPremiumPresence(currentUser);
  const photos = currentUser.photos || [];
  const activeIntent: IntentMode = isIntentMode(currentUser.intentMode)
    ? currentUser.intentMode
    : "DATING";
  const heroAccent =
    getShopItem(currentUser.activeCrown)?.accentHex ||
    getShopItem(currentUser.activeFrame)?.accentHex ||
    "#38BDF8";

  async function patchProfile(
    payload: Record<string, unknown>,
    successMsg?: string
  ): Promise<boolean> {
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Değişiklik kaydedilemedi.");
        return false;
      }
      if (data.user) {
        onUserUpdated(data.user);
      }
      if (successMsg) {
        toast.success(successMsg);
      }
      return true;
    } catch {
      toast.error("Sunucu bağlantısında hata oluştu.");
      return false;
    }
  }

  async function handlePhotoAdd(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (photos.length >= 4) {
      toast.info("En fazla 4 profil fotoğrafı ekleyebilirsin.");
      e.target.value = "";
      return;
    }

    setUploadingPhoto(true);
    try {
      const dataUrl = await compressImageFile(file);
      const nextPhotos = [...photos, dataUrl].slice(0, 4);
      await patchProfile({ photos: nextPhotos }, "Fotoğraf lookbook galerine eklendi.");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Fotoğraf yüklenemedi.");
    } finally {
      setUploadingPhoto(false);
      e.target.value = "";
    }
  }

  async function handleRemovePhoto(idx: number) {
    const nextPhotos = photos.filter((_, i) => i !== idx);
    setUploadingPhoto(true);
    await patchProfile({ photos: nextPhotos }, "Fotoğraf kaldırıldı.");
    setUploadingPhoto(false);
  }

  async function handleMakePrimaryPhoto(idx: number) {
    if (idx === 0) return;
    const chosen = photos[idx];
    const rest = photos.filter((_, i) => i !== idx);
    setUploadingPhoto(true);
    await patchProfile({ photos: [chosen, ...rest] }, "Kapak fotoğrafın güncellendi.");
    setUploadingPhoto(false);
  }

  async function handleSwitchIntent(nextMode: IntentMode) {
    if (nextMode === activeIntent) return;
    onUserUpdated({ ...currentUser, intentMode: nextMode });
    await patchProfile(
      { intentMode: nextMode },
      `Kampüs modun "${INTENT_META[nextMode].short}" olarak güncellendi.`
    );
  }

  async function handleToggleHideSameDept() {
    const nextVal = !currentUser.hideSameDepartment;
    setSavingQuick(true);
    const ok = await patchProfile(
      { hideSameDepartment: nextVal },
      nextVal ? "Aynı bölüm gizliliği aktif." : "Aynı bölüm gizliliği kapatıldı."
    );
    setSavingQuick(false);
    if (ok) {
      onPrivacyChanged();
    }
  }

  async function handleToggleInterest(tag: string) {
    const currentList = currentUser.interests || [];
    const nextList = currentList.includes(tag)
      ? currentList.filter((item) => item !== tag)
      : [...currentList, tag].slice(0, 12);

    onUserUpdated({ ...currentUser, interests: nextList });
    await patchProfile({ interests: nextList });
  }

  async function handleSaveIdentity(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error("Adın en az 2 karakter olmalı.");
      return;
    }
    setSavingForm(true);
    const ok = await patchProfile(
      {
        name: name.trim(),
        age: Number(age) || 20,
        faculty: faculty.trim(),
        department: department.trim(),
        bio: bio.trim(),
        promptQuestion,
        promptAnswer: promptAnswer.trim(),
      },
      "Kimlik ve buz kırıcı bilgilerin güncellendi."
    );
    setSavingForm(false);
    if (ok) setOpenDrawer(null);
  }

  async function handleSaveSecurity(e: React.FormEvent) {
    e.preventDefault();
    setSavingForm(true);
    const ok = await patchProfile(
      {
        recoveryGmail: recoveryGmail.trim(),
        recoveryPhone: recoveryPhone.trim(),
        mfaEnabled,
      },
      "Güvenlik ve kurtarma ayarların kaydedildi."
    );
    setSavingForm(false);
    if (ok) setOpenDrawer(null);
  }

  async function handleConfirmDeleteAccount() {
    setDeletingAccount(true);
    try {
      const res = await fetch("/api/profile", { method: "DELETE" });
      if (res.ok) {
        toast.info("Hesabın ve tüm verilerin kalıcı olarak silindi.");
        setDeleteModalOpen(false);
        onAccountDeleted();
      } else {
        toast.error("Hesap silinemedi.");
      }
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setDeletingAccount(false);
    }
  }

  return (
    <div className="flex-1 p-3.5 overflow-y-auto animate-tab-fade">
      {/* === BENTO GRID PROFİL MİMARİSİ === */}
      <div className="grid grid-cols-2 gap-2.5 pb-2">
        {/* BENTO 1 (TAM GENİŞLİK): HERO KİMLİK KARTI */}
        <div className="col-span-2 relative rounded-3xl kampo-glass-card p-4.5 overflow-hidden">
          <div
            aria-hidden="true"
            style={{
              background: `radial-gradient(circle, ${heroAccent}26 0%, transparent 70%)`,
            }}
            className="pointer-events-none absolute -top-10 -left-6 w-48 h-48 rounded-full blur-2xl"
          />
          <AmbientCardParticles active={premiumLook} />
          <div className="relative z-20 flex items-center gap-4 pl-1">
            <UserAvatarWithCosmetics
              user={currentUser}
              size="lg"
              showBoostBadge
              nowMs={nowMs}
              useLogoFallback
            />

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#A1A1AA]">
                  {universityCode} {"//"} .EDU.TR ONAYLI
                </span>
                {boosted && (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-[#CCFF00] px-2 py-0.5 font-mono text-[9px] font-black text-[#09090B]">
                    <BadgeVectorIcon badgeId="boost" className="w-2.5 h-2.5" />
                    AKTİF BOOST
                  </span>
                )}
              </div>

              <h2
                className={`text-xl font-black tracking-tight truncate ${
                  premiumLook ? "kampo-name-shimmer" : "text-[#FAFAFA]"
                }`}
              >
                {currentUser.name
                  ? `${currentUser.name}, ${currentUser.age || 20}`
                  : "Kampüs Profilin"}
              </h2>

              <div className="flex items-center gap-1.5 flex-wrap">
                <UserBadges user={currentUser} size="xs" nowMs={nowMs} />
              </div>

              <p className="font-mono text-[11px] text-[#71717A] truncate">
                {currentUser.email}
              </p>
            </div>
          </div>

          {currentUser.bio && (
            <p className="relative z-20 mt-3 pt-2.5 border-t border-white/8 text-xs text-[#D4D4D8] line-clamp-2 leading-relaxed">
              {currentUser.bio}
            </p>
          )}
        </div>

        {/* BENTO 2 (SOL KARE): PROFİL DOLULUK METRESİ */}
        <div className="col-span-1 rounded-3xl border border-white/10 bg-[#111114] p-3.5 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#A1A1AA]">
              DOLULUK
            </span>
            <span className="font-mono text-sm font-black text-[#CCFF00] tabular-nums">
              {completion.percent}%
            </span>
          </div>

          <div className="h-1.5 rounded-full bg-white/8 overflow-hidden">
            <div
              style={{ width: `${completion.percent}%` }}
              className="h-full rounded-full bg-linear-to-r from-[#CCFF00] to-[#38BDF8] transition-all duration-500"
            />
          </div>

          <p className="text-[11px] text-[#A1A1AA] leading-snug line-clamp-2">
            {nextMissing ? (
              <span>Eksik: {nextMissing.label}</span>
            ) : (
              <span className="text-[#CCFF00] inline-flex items-center gap-1 font-medium">
                <Check className="w-3 h-3 shrink-0" /> Maksimum görünürlük
              </span>
            )}
          </p>
        </div>

        {/* BENTO 3 (SAĞ KARE): KOZMETİK STÜDYOSU & CÜZDAN */}
        <button
          type="button"
          onClick={() => onOpenShop("crown")}
          className="col-span-1 relative rounded-3xl border border-white/12 bg-linear-to-br from-[#191B24] via-[#13131A] to-[#121216] p-3.5 flex flex-col justify-between gap-2 text-left hover:border-white/25 active:scale-[0.99] transition overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]"
        >
          <div className="flex items-center justify-between w-full">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-300">
              ATÖLYE & VIP
            </span>
            <Sparkles className="w-3.5 h-3.5 text-[#CCFF00]" />
          </div>

          <div className="font-mono text-lg font-black text-[#FAFAFA] tabular-nums flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-[#CCFF00]" />
            <span>{currentUser.role === "ADMIN" ? "∞" : currentUser.coins}</span>
            <span className="text-[10px] text-zinc-400 font-semibold">COIN</span>
          </div>

          <span className="text-[11px] font-medium text-zinc-400 truncate w-full">
            {currentUser.role === "ADMIN"
              ? "Admin · Tümü Ücretsiz"
              : currentUser.isPremium
                ? "VIP All-Access Aktif"
                : "Dekor & Çerçeveler →"}
          </span>
        </button>

        {/* BENTO 3.5 (TAM GENİŞLİK): GÜNLÜK SERİ & KAMPÜS DAVET KAROLARI */}
        {growth && (
          <>
            <div className="col-span-2 rounded-3xl kampo-glass-card p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Gift className="w-3.5 h-3.5 text-[#CCFF00]" />
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-200">
                    GÜNLÜK KAMPÜS ÖDÜLÜ · {growth.streak} GÜN SERİ
                  </span>
                </div>
                {growth.canClaimDaily ? (
                  <button
                    type="button"
                    disabled={claimingDaily}
                    onClick={onClaimDailyReward}
                    className="rounded-xl bg-[#CCFF00] px-2.5 py-1 font-mono text-[10px] font-black text-[#09090B] hover:brightness-105 transition disabled:opacity-50"
                  >
                    {claimingDaily ? "..." : `+${growth.todayRewardCoins} Coin Al`}
                  </button>
                ) : (
                  <span className="font-mono text-[9.5px] text-zinc-500">
                    24s içinde alındı ✓
                  </span>
                )}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {growth.rewardsSchedule.map((coins, idx) => {
                  const dayNum = idx + 1;
                  const completed =
                    !growth.canClaimDaily
                      ? dayNum <= growth.streak
                      : dayNum <= growth.streak % 7;
                  const isCurrentTarget =
                    growth.canClaimDaily && dayNum === (growth.streak % 7) + 1;

                  return (
                    <div
                      key={dayNum}
                      className={`rounded-xl border py-1.5 text-center font-mono transition ${
                        completed
                          ? "border-[#CCFF00]/40 bg-[#CCFF00]/12 text-[#CCFF00]"
                          : isCurrentTarget
                            ? "border-white/30 bg-white/[0.08] text-white"
                            : "border-white/[0.06] bg-[#16161C] text-zinc-500"
                      }`}
                    >
                      <div className="text-[8px] opacity-75">G{dayNum}</div>
                      <div className="text-[10px] font-bold">+{coins}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="col-span-2 rounded-3xl kampo-glass-card p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-sky-300">
                    KAMPÜSE DAVET ET · +50 COIN
                  </span>
                  {growth.referralCount > 0 && (
                    <span className="rounded-full bg-sky-400/14 border border-sky-300/35 px-1.5 py-0.5 font-mono text-[8.5px] font-bold text-sky-200">
                      {growth.referralCount} Davet
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-zinc-400 leading-snug">
                  Bağlantınla kayıt olan her .edu.tr arkadaşınla ikiniz de{" "}
                  <strong className="text-zinc-200">+50 Coin</strong> kazanırsınız.
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={onCopyInviteLink}
                  title="Davet Bağlantısını Kopyala"
                  className="rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/14 p-2 text-zinc-200 transition"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onShareInviteLink}
                  className="rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/16 px-3 py-2 text-[11px] font-bold text-zinc-100 inline-flex items-center gap-1.5 transition"
                >
                  <Share2 className="w-3.5 h-3.5 text-[#CCFF00]" />
                  <span>Paylaş</span>
                </button>
              </div>
            </div>
          </>
        )}

        {/* BENTO 4 (SOL KARE): BÖLÜM & KAMPÜS BİLGİSİ */}
        <button
          type="button"
          onClick={() =>
            setOpenDrawer((curr) => (curr === "identity" ? null : "identity"))
          }
          className="col-span-1 rounded-3xl border border-white/10 bg-[#111114] p-3.5 flex flex-col justify-between gap-2 text-left hover:border-white/25 transition"
        >
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#71717A]">
            AKADEMİK
          </span>
          <div className="text-xs font-bold text-[#FAFAFA] line-clamp-2 leading-snug">
            {currentUser.department || "Bölüm eklemek için dokun"}
          </div>
          <span className="font-mono text-[10px] text-[#38BDF8] truncate w-full">
            {currentUser.faculty || `${universityCode} Kampüsü`}
          </span>
        </button>

        {/* BENTO 5 (SAĞ KARE): BÖLÜM GİZLİLİĞİ ANAHTARI */}
        <button
          type="button"
          disabled={savingQuick}
          onClick={handleToggleHideSameDept}
          className="col-span-1 rounded-3xl border border-white/10 bg-[#111114] p-3.5 flex flex-col justify-between gap-2 text-left hover:border-white/25 transition"
        >
          <div className="flex items-center justify-between w-full">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#71717A]">
              GİZLİLİK
            </span>
            <EyeOff
              className={`w-3.5 h-3.5 ${
                currentUser.hideSameDepartment ? "text-[#CCFF00]" : "text-[#71717A]"
              }`}
            />
          </div>
          <div className="text-xs font-bold text-[#FAFAFA]">Aynı Bölümü Gizle</div>
          <div className="flex items-center justify-between w-full">
            <span className="font-mono text-[10px] text-[#A1A1AA]">
              {currentUser.hideSameDepartment ? "AKTİF" : "KAPALI"}
            </span>
            <span
              className={`h-4 w-8 rounded-full p-0.5 transition flex items-center ${
                currentUser.hideSameDepartment ? "bg-[#CCFF00]" : "bg-white/15"
              }`}
            >
              <span
                className={`h-3 w-3 rounded-full bg-[#09090B] transition ${
                  currentUser.hideSameDepartment ? "translate-x-4" : "translate-x-0"
                }`}
              />
            </span>
          </div>
        </button>

        {/* BENTO 6 (ADMİN ÖZEL): ADMİN KOMUTA MERKEZİ */}
        {currentUser.role === "ADMIN" && (
          <button
            type="button"
            onClick={onOpenAdmin}
            className="col-span-2 rounded-3xl border border-[#38BDF8]/40 bg-linear-to-r from-[#38BDF8]/14 via-[#111114] to-[#111114] p-3.5 flex items-center justify-between gap-3 hover:border-[#38BDF8]/75 transition"
          >
            <div className="flex items-center gap-3 text-left">
              <div className="w-9 h-9 rounded-2xl bg-[#38BDF8]/15 border border-[#38BDF8]/40 flex items-center justify-center text-[#38BDF8]">
                <Shield className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-black text-[#FAFAFA] flex items-center gap-2">
                  <span>Admin Kontrol Paneli</span>
                  <span className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-white/8 text-[#A1A1AA]">
                    KEŞFET&apos;TE GİZLİ
                  </span>
                </div>
                <div className="text-[11px] text-[#A1A1AA]">
                  Üyeler, VIP/Coin tanımlama, kampüs notları ve şikayet moderasyonu
                </div>
              </div>
            </div>
            <span className="font-mono text-[10px] font-bold text-[#38BDF8] shrink-0">
              AÇ →
            </span>
          </button>
        )}

        {/* BENTO 7 (TAM GENİŞLİK): ETKİLEŞİMLİ VİBE / MOD SEÇİCİ */}
        <div className="col-span-2 rounded-3xl border border-white/10 bg-[#111114] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#A1A1AA]">
              AKTİF KAMPÜS MODUN
            </span>
            <span className="font-mono text-[10px] text-[#CCFF00]">
              {INTENT_META[activeIntent].label}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {(["DATING", "STUDY_COFFEE", "EVENT_BUDDY"] as const).map((mode) => {
              const selected = activeIntent === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => handleSwitchIntent(mode)}
                  className={`rounded-2xl border py-2.5 px-2 text-xs font-semibold transition inline-flex items-center justify-center gap-1.5 ${
                    selected
                      ? "border-white/25 bg-white/[0.11] text-white shadow-sm"
                      : "border-white/[0.07] bg-[#17171D] text-zinc-400 hover:text-zinc-100"
                  }`}
                >
                  {selected && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#CCFF00] shadow-[0_0_6px_#CCFF00]" />
                  )}
                  <span className="font-mono text-[10px] text-zinc-500">
                    {INTENT_META[mode].code}
                  </span>
                  <span>{INTENT_META[mode].short}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* BENTO 8 (TAM GENİŞLİK): 4'LÜ LOOKBOOK FOTOĞRAF IZGARASI */}
        <div className="col-span-2 rounded-3xl border border-white/10 bg-[#111114] p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Camera className="w-3.5 h-3.5 text-[#CCFF00]" />
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#FAFAFA]">
                LOOKBOOK GALERİ ({photos.length}/4)
              </span>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoAdd}
              className="hidden"
            />
            {photos.length < 4 && (
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => fileRef.current?.click()}
                className="rounded-xl bg-[#18181B] border border-white/12 hover:border-[#CCFF00]/50 px-2.5 py-1 font-mono text-[10px] font-bold text-[#FAFAFA] transition disabled:opacity-50"
              >
                {uploadingPhoto ? "İŞLENİYOR..." : "+ YÜKLE"}
              </button>
            )}
          </div>

          <div className="grid grid-cols-4 gap-2">
            {[0, 1, 2, 3].map((slotIdx) => {
              const img = photos[slotIdx];
              if (img) {
                return (
                  <div
                    key={slotIdx}
                    className="relative aspect-[3/4] rounded-2xl overflow-hidden border border-white/12 bg-[#18181B]"
                  >
                    <img
                      src={img}
                      alt={`Fotoğraf ${slotIdx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    {slotIdx === 0 ? (
                      <span className="absolute bottom-1 left-1 inline-flex items-center gap-1 rounded-md bg-black/75 backdrop-blur-md border border-white/15 px-1.5 py-0.5 font-mono text-[8px] font-bold text-white">
                        <span className="w-1 h-1 rounded-full bg-[#CCFF00]" />
                        KAPAK
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleMakePrimaryPhoto(slotIdx)}
                        className="absolute bottom-1 left-1 rounded-md bg-black/75 hover:bg-white hover:text-[#09090B] px-1.5 py-0.5 font-mono text-[8px] font-bold text-zinc-200 transition"
                      >
                        0{slotIdx + 1} SEÇ
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(slotIdx)}
                      aria-label="Fotoğrafı kaldır"
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#09090B]/80 hover:bg-rose-500 text-white flex items-center justify-center transition"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                );
              }

              return (
                <button
                  key={slotIdx}
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={() => fileRef.current?.click()}
                  className="aspect-[3/4] rounded-2xl border border-dashed border-white/12 bg-[#18181B]/50 hover:border-[#CCFF00]/50 hover:text-[#CCFF00] flex flex-col items-center justify-center gap-1 text-[#71717A] transition"
                >
                  <Plus className="w-4 h-4" />
                  <span className="font-mono text-[9px] font-bold">0{slotIdx + 1}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* BENTO 9 (TAM GENİŞLİK): İLGİ ALANLARI ETİKET BULUTU */}
        <div className="col-span-2 rounded-3xl border border-white/10 bg-[#111114] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#A1A1AA]">
              FREKANS ETİKETLERİ ({currentUser.interests.length})
            </span>
            <span className="font-mono text-[9px] text-[#71717A]">OTOMATİK KAYIT</span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {ALL_INTERESTS.map((interest) => {
              const active = currentUser.interests.includes(interest);
              return (
                <button
                  key={interest}
                  type="button"
                  onClick={() => handleToggleInterest(interest)}
                  className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold transition active:scale-95 ${
                    active
                      ? "border-[#CCFF00]/60 bg-[#CCFF00]/14 text-[#CCFF00]"
                      : "border-white/8 bg-[#18181B] text-[#A1A1AA] hover:text-[#FAFAFA]"
                  }`}
                >
                  {interest}
                </button>
              );
            })}
          </div>
        </div>

        {/* BENTO 10 & 11: DÜZENLEME & GÜVENLİK AKORDEON KAROLARI */}
        <button
          type="button"
          onClick={() =>
            setOpenDrawer((curr) => (curr === "identity" ? null : "identity"))
          }
          className={`col-span-1 rounded-2xl border p-3 flex items-center justify-between transition ${
            openDrawer === "identity"
              ? "border-[#CCFF00]/60 bg-[#18181B] text-[#CCFF00]"
              : "border-white/10 bg-[#111114] text-[#FAFAFA] hover:border-white/25"
          }`}
        >
          <span className="inline-flex items-center gap-2 text-xs font-bold">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Profil & Bio</span>
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform ${
              openDrawer === "identity" ? "rotate-180" : ""
            }`}
          />
        </button>

        <button
          type="button"
          onClick={() =>
            setOpenDrawer((curr) => (curr === "security" ? null : "security"))
          }
          className={`col-span-1 rounded-2xl border p-3 flex items-center justify-between transition ${
            openDrawer === "security"
              ? "border-[#38BDF8]/60 bg-[#18181B] text-[#38BDF8]"
              : "border-white/10 bg-[#111114] text-[#FAFAFA] hover:border-white/25"
          }`}
        >
          <span className="inline-flex items-center gap-2 text-xs font-bold">
            <Lock className="w-3.5 h-3.5" />
            <span>Güvenlik & 2FA</span>
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform ${
              openDrawer === "security" ? "rotate-180" : ""
            }`}
          />
        </button>

        {/* AÇILIR KİMLİK & BUZ KIRICI DÜZENLEYİCİ */}
        {openDrawer === "identity" && (
          <form
            onSubmit={handleSaveIdentity}
            className="col-span-2 rounded-3xl border border-[#CCFF00]/30 bg-[#111114] p-4 space-y-3 animate-tab-fade"
          >
            <div className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#CCFF00]">
              KİMLİK, BÖLÜM & BUZ KIRICI
            </div>

            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Adın"
                className="col-span-2 rounded-xl border border-white/10 bg-[#09090B] px-3 py-2.5 text-xs text-white outline-none focus:border-[#CCFF00]"
              />
              <input
                type="number"
                min={17}
                max={35}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="Yaş"
                className="rounded-xl border border-white/10 bg-[#09090B] px-3 py-2.5 text-xs text-white outline-none focus:border-[#CCFF00]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={faculty}
                onChange={(e) => setFaculty(e.target.value)}
                placeholder="Fakülte"
                className="rounded-xl border border-white/10 bg-[#09090B] px-3 py-2.5 text-xs text-white outline-none focus:border-[#CCFF00]"
              />
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="Bölüm & Sınıf"
                className="rounded-xl border border-white/10 bg-[#09090B] px-3 py-2.5 text-xs text-white outline-none focus:border-[#CCFF00]"
              />
            </div>

            <div className="space-y-1">
              <textarea
                rows={3}
                maxLength={280}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Kendinden, favori kampüs köşenden veya müzik zevkinden bahset..."
                className="w-full rounded-xl border border-white/10 bg-[#09090B] px-3 py-2.5 text-xs text-white outline-none focus:border-[#CCFF00] resize-none"
              />
              <div className="text-right font-mono text-[10px] text-[#71717A]">
                {bio.length}/280
              </div>
            </div>

            <div className="space-y-1.5">
              <select
                value={promptQuestion}
                onChange={(e) => setPromptQuestion(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#09090B] px-3 py-2.5 text-xs text-white outline-none focus:border-[#CCFF00]"
              >
                {PROMPT_OPTIONS.map((q) => (
                  <option key={q} value={q}>
                    {q}
                  </option>
                ))}
              </select>
              <input
                type="text"
                maxLength={200}
                value={promptAnswer}
                onChange={(e) => setPromptAnswer(e.target.value)}
                placeholder="Buz kırıcı cevabın..."
                className="w-full rounded-xl border border-white/10 bg-[#09090B] px-3 py-2.5 text-xs text-white outline-none focus:border-[#CCFF00]"
              />
            </div>

            <button
              type="submit"
              disabled={savingForm}
              className="w-full rounded-2xl bg-[#CCFF00] py-2.5 text-xs font-black text-[#09090B] inline-flex items-center justify-center gap-1.5 hover:brightness-105 transition disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingForm ? "Kaydediliyor..." : "Bilgileri Kaydet"}</span>
            </button>
          </form>
        )}

        {/* AÇILIR GÜVENLİK & KURTARMA PANELİ */}
        {openDrawer === "security" && (
          <form
            onSubmit={handleSaveSecurity}
            className="col-span-2 rounded-3xl border border-[#38BDF8]/30 bg-[#111114] p-4 space-y-3 animate-tab-fade"
          >
            <div className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#38BDF8]">
              KURTARMA HESABI & 2FA KORUMASI
            </div>
            <p className="text-[11px] text-[#A1A1AA]">
              Mezuniyet sonrası erişim için kişisel Gmail veya telefonunu bağla. Diğer üyelere
              hiçbir zaman gösterilmez.
            </p>

            <div className="relative">
              <Mail className="w-3.5 h-3.5 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={recoveryGmail}
                onChange={(e) => setRecoveryGmail(e.target.value)}
                placeholder="Kurtarma Gmail (ornek@gmail.com)"
                className="w-full rounded-xl border border-white/10 bg-[#09090B] pl-9 pr-3 py-2.5 text-xs text-white outline-none focus:border-[#38BDF8]"
              />
            </div>

            <div className="relative">
              <Phone className="w-3.5 h-3.5 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                value={recoveryPhone}
                onChange={(e) => setRecoveryPhone(e.target.value)}
                placeholder="Kurtarma Telefon (05XX XXX XX XX)"
                className="w-full rounded-xl border border-white/10 bg-[#09090B] pl-9 pr-3 py-2.5 text-xs text-white outline-none focus:border-[#38BDF8]"
              />
            </div>

            <label className="flex items-center justify-between text-xs text-[#D4D4D8] pt-1 cursor-pointer">
              <span>İki aşamalı kurtarma doğrulaması (2FA)</span>
              <input
                type="checkbox"
                checked={mfaEnabled}
                onChange={(e) => setMfaEnabled(e.target.checked)}
                className="accent-[#CCFF00] w-4 h-4"
              />
            </label>

            <button
              type="submit"
              disabled={savingForm}
              className="w-full rounded-2xl bg-[#38BDF8] py-2.5 text-xs font-black text-[#09090B] inline-flex items-center justify-center gap-1.5 hover:brightness-105 transition disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingForm ? "Kaydediliyor..." : "Güvenlik Ayarlarını Kaydet"}</span>
            </button>
          </form>
        )}

        {/* BENTO 12 (TAM GENİŞLİK): YASAL, OTURUM VE HESAP SİLME */}
        <div className="col-span-2 rounded-3xl border border-white/10 bg-[#111114] p-3.5 space-y-2.5">
          <button
            type="button"
            onClick={onOpenTerms}
            className="w-full flex items-center justify-between text-xs text-[#A1A1AA] hover:text-[#FAFAFA] py-0.5 transition"
          >
            <span className="inline-flex items-center gap-2">
              <FileText className="w-3.5 h-3.5 text-[#CCFF00]" />
              <span>Kullanıcı Sözleşmesi, Topluluk Kuralları & KVKK</span>
            </span>
            <span className="font-mono text-[10px] text-[#71717A]">OKU →</span>
          </button>

          <div className="border-t border-white/8 pt-2.5 flex items-center gap-2">
            <button
              type="button"
              onClick={onLogout}
              className="flex-1 rounded-2xl border border-white/10 bg-[#18181B] py-2.5 text-xs font-semibold text-[#D4D4D8] hover:text-white hover:border-white/25 inline-flex items-center justify-center gap-1.5 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Çıkış Yap</span>
            </button>

            <button
              type="button"
              onClick={() => setDeleteModalOpen(true)}
              className="rounded-2xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/18 px-3.5 py-2.5 text-xs font-semibold text-rose-300 inline-flex items-center gap-1.5 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hesabı Sil</span>
            </button>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={deleteModalOpen}
        title="Hesabını Kalıcı Olarak Sil"
        description="Tüm profilin, fotoğrafların, kampüs notların, kozmetiklerin ve eşleşmelerin geri döndürülemez şekilde silinecek. Devam etmek istiyor musun?"
        confirmLabel="Evet, Kalıcı Sil"
        busy={deletingAccount}
        onConfirm={handleConfirmDeleteAccount}
        onClose={() => setDeleteModalOpen(false)}
      />
    </div>
  );
}
