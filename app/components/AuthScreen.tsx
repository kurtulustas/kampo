/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  FileText,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  ALL_INTERESTS,
  INTENT_META,
  PROMPT_OPTIONS,
  isIntentMode,
  type IntentMode,
  type KampoUser,
} from "@/lib/types";
import { compressImageFile } from "@/lib/image";
import { KampoLogo } from "./KampoLogo";
import { useToast } from "./ToastProvider";

export function AuthScreen({
  step,
  setStep,
  currentUser,
  universityCode,
  setUniversityCode,
  onAuthenticated,
  onGuestBrowse,
  onOpenTerms,
}: {
  step: "email" | "otp" | "onboarding";
  setStep: (s: "email" | "otp" | "onboarding" | "app") => void;
  currentUser: KampoUser | null;
  universityCode: string;
  setUniversityCode: (code: string) => void;
  onAuthenticated: (user: KampoUser) => void;
  onGuestBrowse: () => void;
  onOpenTerms: () => void;
}) {
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  const photoInputRef = useRef<HTMLInputElement>(null);
  const [obStep, setObStep] = useState<1 | 2>(1);
  const [obPhoto, setObPhoto] = useState<string | null>(currentUser?.photos?.[0] || null);
  const [obName, setObName] = useState(currentUser?.name || "");
  const [obAge, setObAge] = useState(String(currentUser?.age || 20));
  const [obFaculty, setObFaculty] = useState(currentUser?.faculty || "");
  const [obDepartment, setObDepartment] = useState(currentUser?.department || "");
  const [obIntent, setObIntent] = useState<IntentMode>(
    isIntentMode(currentUser?.intentMode) ? currentUser.intentMode : "DATING"
  );
  const [obBio, setObBio] = useState(currentUser?.bio || "");
  const [obInterests, setObInterests] = useState<string[]>(
    currentUser?.interests && currentUser.interests.length > 0
      ? currentUser.interests
      : ["Gece Kahvesi", "Sinema", "Müzik"]
  );
  const [obPromptQ, setObPromptQ] = useState(currentUser?.promptQuestion || PROMPT_OPTIONS[0]);
  const [obPromptA, setObPromptA] = useState(currentUser?.promptAnswer || "");
  const [obHideSameDept, setObHideSameDept] = useState(currentUser?.hideSameDepartment ?? true);
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  async function sendOtpRequest(targetEmail: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Doğrulama kodu gönderilemedi.");
      } else {
        setUniversityCode(data.universityCode || "ADU");
        setStep("otp");
        setResendCooldown(30);
        toast.info(data.message || "Doğrulama kodu gönderildi.");
      }
    } catch {
      setError("Sunucu bağlantısında hata oluştu.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    await sendOtpRequest(email);
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (otp.trim().length !== 6) {
      setError("6 haneli doğrulama kodunu eksiksiz gir.");
      return;
    }

    setLoading(true);
    try {
      let storedRef = "";
      try {
        storedRef = window.localStorage.getItem("kampo_ref") || "";
      } catch {
        // Yoksay
      }

      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          code: otp,
          acceptTerms: true,
          referralCode: storedRef,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Kod doğrulanamadı.");
      } else if (data.user) {
        if (data.referralBonusAwarded) {
          toast.success(
            "Davet bağlantısıyla katıldın! +50 Kampo Coin hesabına tanımlandı."
          );
        }
        try {
          window.localStorage.removeItem("kampo_ref");
        } catch {
          // Yoksay
        }
        const u: KampoUser = data.user;
        setObName(u.name || "");
        setObAge(String(u.age || 20));
        setObDepartment(u.department || "");
        setObFaculty(u.faculty || "");
        setObBio(u.bio || "");
        setObPhoto(u.photos?.[0] || null);
        if (isIntentMode(u.intentMode)) setObIntent(u.intentMode);
        if (Array.isArray(u.interests) && u.interests.length > 0) setObInterests(u.interests);
        if (u.promptQuestion) setObPromptQ(u.promptQuestion);
        if (u.promptAnswer) setObPromptA(u.promptAnswer);
        setObHideSameDept(u.hideSameDepartment);
        onAuthenticated(u);
      }
    } catch {
      setError("Doğrulama sırasında bağlantı hatası oluştu.");
    } finally {
      setLoading(false);
    }
  }

  async function handleOnboardingPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setObPhoto(compressed);
      toast.success("Fotoğraf hazır.");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Fotoğraf işlenemedi.");
    } finally {
      e.target.value = "";
    }
  }

  async function handleCompleteOnboarding(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (obName.trim().length < 2 || !obDepartment.trim()) {
      setError("Lütfen adını ve bölümünü gir.");
      return;
    }

    setSavingProfile(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: obName.trim(),
          age: Number(obAge) || 20,
          faculty: obFaculty.trim() || `${universityCode} Kampüsü`,
          department: obDepartment.trim(),
          bio:
            obBio.trim() ||
            `${universityCode} kampüsünde yeni insanlarla tanışmak için buradayım.`,
          intentMode: obIntent,
          interests: obInterests,
          promptQuestion: obPromptQ,
          promptAnswer: obPromptA.trim() || "İyi bir kahve ve samimi sohbet.",
          hideSameDepartment: obHideSameDept,
          ...(obPhoto ? { photos: [obPhoto] } : {}),
          isOnboarded: true,
          acceptTerms: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Profil kaydedilemedi.");
      } else if (data.user) {
        toast.success("Kampo kimliğin oluşturuldu, hoş geldin.");
        onAuthenticated(data.user);
      }
    } catch {
      setError("Profil kaydedilirken bir sorun oluştu.");
    } finally {
      setSavingProfile(false);
    }
  }

  if (step === "onboarding") {
    return (
      <section className="relative z-10 w-full max-w-104 mx-4 rounded-4xl border border-white/12 bg-[#111114]/96 backdrop-blur-2xl p-6 shadow-[0_32px_100px_rgba(0,0,0,0.9)] space-y-5 animate-modal-pop">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <KampoLogo size={38} />
            <div>
              <h2 className="text-base font-black tracking-tight">Kampüs Kartını Kur</h2>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#A1A1AA]">
                {universityCode} {"//"} ADIM 0{obStep}/02
              </p>
            </div>
          </div>
          <div className="flex gap-1.5">
            <span className="w-7 h-1.5 rounded-full bg-[#CCFF00]" />
            <span
              className={`w-7 h-1.5 rounded-full transition-colors ${
                obStep === 2 ? "bg-[#38BDF8]" : "bg-white/12"
              }`}
            />
          </div>
        </div>

        <form onSubmit={handleCompleteOnboarding} className="space-y-4">
          {obStep === 1 ? (
            <div className="space-y-3.5">
              <div className="rounded-2xl border border-white/10 bg-[#18181B] p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl overflow-hidden bg-[#09090B] border border-white/12 flex items-center justify-center shrink-0">
                    {obPhoto ? (
                      <img src={obPhoto} alt="Önizleme" className="w-full h-full object-cover" />
                    ) : (
                      <Camera className="w-5 h-5 text-[#CCFF00]" />
                    )}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#FAFAFA]">
                      Kapak Fotoğrafı{" "}
                      <span className="text-[#71717A] font-normal">(Önerilen)</span>
                    </div>
                    <p className="text-[11px] text-[#A1A1AA]">
                      Fotoğraflı profiller 4 kat daha fazla eşleşir.
                    </p>
                  </div>
                </div>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleOnboardingPhoto}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="shrink-0 rounded-xl border border-white/14 bg-[#09090B] hover:border-[#CCFF00]/60 px-3 py-1.5 font-mono text-[10px] font-bold text-[#FAFAFA] transition"
                >
                  {obPhoto ? "DEĞİŞTİR" : "SEÇ"}
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="col-span-2 space-y-1">
                  <label className="font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]">
                    ADIN
                  </label>
                  <input
                    type="text"
                    required
                    value={obName}
                    onChange={(e) => setObName(e.target.value)}
                    placeholder="Örn. Deniz"
                    className="w-full rounded-xl border border-white/10 bg-[#09090B] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#CCFF00] transition"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]">
                    YAŞ
                  </label>
                  <input
                    type="number"
                    min={17}
                    max={35}
                    value={obAge}
                    onChange={(e) => setObAge(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#09090B] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#CCFF00] transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]">
                    FAKÜLTE
                  </label>
                  <input
                    type="text"
                    value={obFaculty}
                    onChange={(e) => setObFaculty(e.target.value)}
                    placeholder="Örn. Mühendislik"
                    className="w-full rounded-xl border border-white/10 bg-[#09090B] px-3 py-2.5 text-xs text-white outline-none focus:border-[#CCFF00] transition"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]">
                    BÖLÜM & SINIF
                  </label>
                  <input
                    type="text"
                    required
                    value={obDepartment}
                    onChange={(e) => setObDepartment(e.target.value)}
                    placeholder="Örn. Bilgisayar • 3"
                    className="w-full rounded-xl border border-white/10 bg-[#09090B] px-3 py-2.5 text-xs text-white outline-none focus:border-[#CCFF00] transition"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]">
                  KAMPÜS MODUN
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["DATING", "STUDY_COFFEE", "EVENT_BUDDY"] as const).map((mode) => (
                    <button
                      type="button"
                      key={mode}
                      onClick={() => setObIntent(mode)}
                      className={`rounded-xl border py-2.5 px-2 text-xs font-semibold transition inline-flex items-center justify-center gap-1.5 ${
                        obIntent === mode
                          ? "border-white/25 bg-white/[0.11] text-white shadow-sm"
                          : "border-white/10 bg-[#18181B] text-zinc-400 hover:text-white"
                      }`}
                    >
                      {obIntent === mode && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#CCFF00]" />
                      )}
                      <span className="font-mono text-[9px] text-zinc-500">
                        {INTENT_META[mode].code}
                      </span>
                      <span>{INTENT_META[mode].short}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#18181B] p-3 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold">Kendi bölümümü gizle</div>
                  <div className="text-[10px] text-[#A1A1AA]">
                    Sınıf arkadaşların seni Keşfet akışında görmez
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setObHideSameDept(!obHideSameDept)}
                  className={`h-6 w-11 rounded-full p-0.5 transition shrink-0 ${
                    obHideSameDept ? "bg-[#CCFF00]" : "bg-white/15"
                  }`}
                >
                  <div
                    className={`h-5 w-5 rounded-full bg-[#09090B] transition ${
                      obHideSameDept ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {error && (
                <p className="rounded-xl bg-rose-500/15 border border-rose-500/35 px-3 py-2 text-xs text-rose-200">
                  {error}
                </p>
              )}

              <button
                type="button"
                onClick={() => {
                  if (obName.trim().length < 2 || !obDepartment.trim()) {
                    setError("Devam etmek için adını ve bölümünü yaz.");
                    return;
                  }
                  setError(null);
                  setObStep(2);
                }}
                className="w-full rounded-2xl bg-[#CCFF00] py-3.5 text-sm font-black text-[#09090B] hover:brightness-105 active:scale-[0.99] transition"
              >
                Sonraki Adım
              </button>
            </div>
          ) : (
            <div className="space-y-3.5">
              <div className="space-y-1.5">
                <label className="font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]">
                  FREKANS ETİKETLERİN ({obInterests.length} SEÇİLİ)
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {ALL_INTERESTS.map((tag) => {
                    const active = obInterests.includes(tag);
                    return (
                      <button
                        type="button"
                        key={tag}
                        onClick={() =>
                          setObInterests((prev) =>
                            prev.includes(tag)
                              ? prev.filter((x) => x !== tag)
                              : [...prev, tag].slice(0, 8)
                          )
                        }
                        className={`rounded-xl border py-2 px-1.5 text-[11px] font-semibold transition ${
                          active
                            ? "border-[#CCFF00]/65 bg-[#CCFF00]/14 text-[#CCFF00]"
                            : "border-white/10 bg-[#18181B] text-[#A1A1AA] hover:text-white"
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]">
                  BUZ KIRICI SORU
                </label>
                <select
                  value={obPromptQ}
                  onChange={(e) => setObPromptQ(e.target.value)}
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
                  value={obPromptA}
                  onChange={(e) => setObPromptA(e.target.value)}
                  placeholder="Kısa ve karakteristik cevabın..."
                  className="w-full rounded-xl border border-white/10 bg-[#09090B] px-3 py-2.5 text-xs text-white outline-none focus:border-[#CCFF00]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]">
                  KISA BIO
                </label>
                <textarea
                  rows={2}
                  maxLength={280}
                  value={obBio}
                  onChange={(e) => setObBio(e.target.value)}
                  placeholder="Kampüste seni nerede bulabiliriz?"
                  className="w-full rounded-xl border border-white/10 bg-[#09090B] px-3 py-2 text-xs text-white outline-none focus:border-[#CCFF00] resize-none"
                />
              </div>

              {error && (
                <p className="rounded-xl bg-rose-500/15 border border-rose-500/35 px-3 py-2 text-xs text-rose-200">
                  {error}
                </p>
              )}

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setObStep(1)}
                  className="rounded-2xl border border-white/10 bg-[#18181B] py-3 text-xs font-bold text-[#A1A1AA] hover:text-white transition"
                >
                  Geri
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="col-span-2 rounded-2xl bg-[#CCFF00] py-3 text-sm font-black text-[#09090B] hover:brightness-105 transition disabled:opacity-50"
                >
                  {savingProfile ? "Kaydediliyor..." : "Kampüse Başla"}
                </button>
              </div>
            </div>
          )}
        </form>
      </section>
    );
  }

  return (
    <section className="relative z-10 w-full max-w-100 mx-4 rounded-4xl border border-white/12 bg-[#111114]/96 backdrop-blur-2xl p-7 shadow-[0_32px_100px_rgba(0,0,0,0.9)] space-y-6 animate-modal-pop">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <KampoLogo size={42} />
          <div>
            <h1 className="text-xl font-black tracking-[-0.03em]">KAMPO</h1>
            <p className="font-mono text-[9px] uppercase tracking-[0.22em] text-[#A1A1AA]">
              KAMPÜS ÖZEL AĞI
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#CCFF00]/12 border border-[#CCFF00]/40 px-2.5 py-1 font-mono text-[10px] font-bold text-[#CCFF00]">
          <ShieldCheck className="w-3.5 h-3.5" />
          .EDU.TR
        </span>
      </div>

      <div className="space-y-2">
        <h2 className="text-[26px] font-black tracking-[-0.03em] leading-[1.15]">
          Sadece gerçek öğrenciler,{" "}
          <span className="text-[#CCFF00]">sıfır sahte hesap.</span>
        </h2>
        <p className="text-xs text-[#A1A1AA] leading-relaxed">
          Üniversite e-postanı doğrula; aynı kampüsteki öğrencilerle tanış, Kampüs Nabzı&apos;na
          not bırak ve eşleş.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {[
          { icon: ShieldCheck, text: "DOĞRULANMIŞ" },
          { icon: Sparkles, text: "SVG ATÖLYE" },
          { icon: CheckCircle2, text: "GİZLİ MOD" },
        ].map((pill) => {
          const Icon = pill.icon;
          return (
            <div
              key={pill.text}
              className="rounded-2xl border border-white/10 bg-[#18181B] px-2 py-2.5 text-center space-y-1"
            >
              <Icon className="w-3.5 h-3.5 text-[#CCFF00] mx-auto" />
              <div className="font-mono text-[9px] font-bold tracking-wider text-[#E4E4E7]">
                {pill.text}
              </div>
            </div>
          );
        })}
      </div>

      {step === "email" ? (
        <form onSubmit={handleSendOtp} className="space-y-3.5">
          <div className="relative group">
            <Mail className="w-4 h-4 text-[#71717A] absolute left-4 top-1/2 -translate-y-1/2 group-focus-within:text-[#CCFF00] transition" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ogrencino@stu.adu.edu.tr"
              className="w-full rounded-2xl border border-white/12 bg-[#09090B] py-3.5 pl-11 pr-4 text-sm text-white placeholder:text-[#52525B] outline-none focus:border-[#CCFF00] transition"
            />
          </div>

          {email.trim().length > 0 && !email.includes("@") && (
            <div className="flex flex-wrap gap-1.5">
              {["@stu.adu.edu.tr", "@adu.edu.tr"].map((suffix) => (
                <button
                  key={suffix}
                  type="button"
                  onClick={() => setEmail(`${email.trim()}${suffix}`)}
                  className="rounded-xl border border-[#CCFF00]/35 bg-[#CCFF00]/10 px-2.5 py-1.5 font-mono text-[10px] font-bold text-[#CCFF00] hover:bg-[#CCFF00]/20 transition"
                >
                  + {email.trim()}
                  {suffix}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between text-[11px] text-[#71717A] px-0.5">
            <span>Devam ederek topluluk kurallarını kabul edersin.</span>
            <button
              type="button"
              onClick={onOpenTerms}
              className="text-[#FAFAFA] hover:text-[#CCFF00] inline-flex items-center gap-1 shrink-0 font-semibold transition"
            >
              <FileText className="w-3 h-3" /> KVKK
            </button>
          </div>

          {error && (
            <p className="rounded-xl bg-rose-500/15 border border-rose-500/35 px-3 py-2 text-xs text-rose-200">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-2xl bg-[#CCFF00] py-3.5 text-sm font-black text-[#09090B] flex items-center justify-center gap-2 shadow-[0_10px_30px_rgba(204,255,0,0.22)] hover:brightness-105 active:scale-[0.98] transition disabled:opacity-50"
          >
            <span>{loading ? "Kod gönderiliyor..." : "Doğrulama Kodu Al"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onGuestBrowse}
            className="w-full rounded-2xl border border-white/10 bg-[#18181B] py-3 text-xs font-bold text-[#A1A1AA] hover:text-white hover:border-white/25 transition"
          >
            Giriş yapmadan Keşfet&apos;e göz at
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp} className="space-y-4">
          <div className="rounded-2xl bg-[#18181B] border border-white/10 p-3.5 text-xs text-[#A1A1AA] leading-relaxed">
            <span className="font-mono text-[#CCFF00] font-bold">{universityCode}</span> kampüsü
            algılandı. <strong className="text-[#FAFAFA]">{email}</strong> adresine gönderdiğimiz
            6 haneli kodu gir.
            <span className="block text-[11px] text-[#71717A] mt-1">
              İpucu: Gelen kutusunda yoksa Gereksiz / Spam klasörünü kontrol et.
            </span>
          </div>

          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
            placeholder="• • • • • •"
            className="w-full rounded-2xl border border-white/15 bg-[#09090B] py-3.5 px-4 text-center font-mono text-2xl tracking-[0.45em] font-black text-[#CCFF00] outline-none focus:border-[#CCFF00] transition"
          />

          {error && (
            <p className="rounded-xl bg-rose-500/15 border border-rose-500/35 px-3 py-2 text-xs text-rose-200">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-2xl bg-[#CCFF00] py-3.5 text-sm font-black text-[#09090B] hover:brightness-105 transition disabled:opacity-50"
          >
            {loading ? "Doğrulanıyor..." : "Kampüse Gir"}
          </button>

          <div className="flex items-center justify-between text-xs pt-1">
            <button
              type="button"
              onClick={() => {
                setStep("email");
                setOtp("");
                setError(null);
              }}
              className="text-[#A1A1AA] hover:text-white transition"
            >
              ← E-postayı değiştir
            </button>

            <button
              type="button"
              disabled={loading || resendCooldown > 0}
              onClick={() => sendOtpRequest(email)}
              className="inline-flex items-center gap-1 text-[#CCFF00] hover:brightness-110 disabled:opacity-40 font-semibold transition"
            >
              <RefreshCw className="w-3 h-3" />
              {resendCooldown > 0 ? `Tekrar gönder (${resendCooldown}s)` : "Kodu tekrar gönder"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
