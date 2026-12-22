/* eslint-disable @next/next/no-img-element */
"use client";
import { TermsModal, AdminPanelModal, ProfileSettingsPanel, type KampoUser } from "./components/KampoExtras";
import { Trash2 as KampoTrashIcon, Flag as KampoFlagIcon, Shield as KampoShieldIcon, FileText as KampoFileIcon } from "lucide-react";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronUp,
  Coffee,
  EyeOff,
  Heart,
  Info,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  User,
  X,
  Zap,
} from "lucide-react";

type IntentMode = "DATING" | "STUDY_COFFEE" | "EVENT_BUDDY";

interface DbUser {
  photos?: string[];
  role?: string;
  isBanned?: boolean;
  recoveryGmail?: string | null;
  recoveryPhone?: string | null;
  mfaEnabled?: boolean;
  termsAcceptedAt?: string | null;
  id: string;
  email: string;
  university: string;
  faculty: string | null;
  department: string | null;
  name: string | null;
  age: number | null;
  bio: string | null;
  intentMode: string;
  hideSameDepartment: boolean;
  interests: string[];
  promptQuestion: string | null;
  promptAnswer: string | null;
  isOnboarded: boolean;
}

interface ProfileSlide {
  image: string;
  caption: string;
  fallbackGradient: string;
}

interface CampusProfile {
  id: string;
  matchId?: string;
  lastMessageText?: string;
  name: string;
  age: number;
  faculty: string;
  department: string;
  distance: string;
  intent: IntentMode;
  matchScore: number;
  commonInterests: string[];
  bio: string;
  promptQuestion: string;
  promptAnswer: string;
  online: boolean;
  instantMatch: boolean;
  autoReply: string;
  slides: ProfileSlide[];
}

interface CampusNoteItem {
  userId?: string;
  id: string;
  spot: string;
  content: string;
  createdAt: string;
  user?: {
    name: string | null;
    department: string | null;
  };
}

interface ChatMessage {
  id: string;
  sender: "me" | "them";
  text: string;
  time: string;
}

let messageSeq = 0;
function createMessageId(suffix: string) {
  messageSeq += 1;
  return `msg-${messageSeq}-${suffix}`;
}

function formatClockTime(iso?: string) {
  if (!iso) return "Şimdi";
  try {
    return new Date(iso).toLocaleTimeString("tr-TR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "Şimdi";
  }
}

function isIntentMode(value: string): value is IntentMode {
  return value === "DATING" || value === "STUDY_COFFEE" || value === "EVENT_BUDDY";
}

function KampoLogo({ size = 38 }: { size?: number }) {
  return (
    <div
      style={{ width: size, height: size }}
      className="relative shrink-0 rounded-[28%] bg-linear-to-br from-[#FF2A2A] via-[#D91424] to-[#8A0A14] shadow-[0_8px_22px_rgba(229,25,38,0.45)] ring-1 ring-white/25 flex items-center justify-center overflow-hidden"
    >
      <div className="pointer-events-none absolute -top-1/2 -left-1/4 w-[145%] h-[88%] -rotate-14 bg-linear-to-b from-white/28 to-transparent" />
      <div className="pointer-events-none absolute inset-0.5 rounded-[23%] border border-white/15" />
      <svg
        viewBox="0 0 42 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10 w-[78%] h-auto drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]"
      >
        <rect
          x="3"
          y="4.5"
          width="14.5"
          height="13.5"
          rx="4.6"
          fill="rgba(16, 7, 9, 0.34)"
          stroke="#FFF9F5"
          strokeWidth="2.5"
        />
        <rect
          x="24.5"
          y="4.5"
          width="14.5"
          height="13.5"
          rx="4.6"
          fill="rgba(16, 7, 9, 0.34)"
          stroke="#FFF9F5"
          strokeWidth="2.5"
        />
        <path
          d="M17.5 10.2C18.9 8.4 23.1 8.4 24.5 10.2"
          stroke="#FFF9F5"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path d="M1.2 8.5H3" stroke="#FFF9F5" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M39 8.5H40.8" stroke="#FFF9F5" strokeWidth="2.5" strokeLinecap="round" />
        <path
          d="M6.8 9.2L9.4 7.4"
          stroke="rgba(255,255,255,0.8)"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M28.3 9.2L30.9 7.4"
          stroke="rgba(255,255,255,0.8)"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

function GlassesIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
      <rect x="2" y="8" width="8" height="7" rx="2.5" />
      <rect x="14" y="8" width="8" height="7" rx="2.5" />
      <path d="M10 11c.8-.9 3.2-.9 4 0" strokeLinecap="round" />
      <path d="M2 10.5H1M23 10.5h-1" strokeLinecap="round" />
    </svg>
  );
}

function BlindCountdownBadge() {
  const [text, setText] = useState("02:14:38");

  useEffect(() => {
    let totalSec = 2 * 3600 + 14 * 60 + 38;
    const timer = setInterval(() => {
      totalSec = totalSec > 0 ? totalSec - 1 : 0;
      const h = String(Math.floor(totalSec / 3600)).padStart(2, "0");
      const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
      const s = String(totalSec % 60).padStart(2, "0");
      setText(`${h}:${m}:${s}`);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <span className="font-mono text-xs font-semibold text-[#FFD2B3] bg-black/40 px-2.5 py-1 rounded-full border border-white/10">
      {text}
    </span>
  );
}

const SLIDE_PRESETS: ProfileSlide[][] = [
  [
    {
      image: "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20600%20800%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%233A1016%22%2F%3E%3Cstop%20offset%3D%2250%25%22%20stop-color%3D%22%23190B0E%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%230A0708%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Crect%20width%3D%22600%22%20height%3D%22800%22%20fill%3D%22url(%23g)%22%2F%3E%3Ccircle%20cx%3D%22300%22%20cy%3D%22310%22%20r%3D%2268%22%20fill%3D%22%23ffffff%22%20fill-opacity%3D%220.06%22%2F%3E%3Cpath%20d%3D%22M180%20540c0-66%2054-110%20120-110s120%2044%20120%20110%22%20fill%3D%22%23ffffff%22%20fill-opacity%3D%220.05%22%2F%3E%3C%2Fsvg%3E",
      caption: "Fotoğraf henüz eklenmedi",
      fallbackGradient: "from-[#5A1818] via-[#2B0E11] to-[#0E0A0B]",
    },
  ],
];

function stableSlideIndex(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) % SLIDE_PRESETS.length;
  }
  return Math.abs(hash);
}

function mapDbUserToCampusProfile(
  u: Record<string, unknown>,
  extra?: { matchId?: string; lastMessageText?: string }
): CampusProfile {
  const rawIntent = typeof u.intentMode === "string" ? u.intentMode : "DATING";
  const intent: IntentMode = isIntentMode(rawIntent) ? rawIntent : "DATING";
  const name = typeof u.name === "string" && u.name.trim() ? u.name : "Öğrenci";
  const id = String(u.id);

  return {
    id,
    matchId: extra?.matchId,
    lastMessageText: extra?.lastMessageText,
    name,
    age: typeof u.age === "number" ? u.age : 20,
    faculty: typeof u.faculty === "string" && u.faculty ? u.faculty : "Kampüs",
    department:
      typeof u.department === "string" && u.department ? u.department : "Bölüm belirtilmedi",
    distance: `${typeof u.university === "string" ? u.university : "ADU"} Kampüsü`,
    intent,
    matchScore: typeof u.matchScore === "number" ? u.matchScore : 85,
    commonInterests: Array.isArray(u.commonInterests)
      ? u.commonInterests.filter((x): x is string => typeof x === "string")
      : ["Kampüs", "Kahve"],
    bio:
      typeof u.bio === "string" && u.bio
        ? u.bio
        : "Kampüste yeni insanlarla tanışmak için buradayım.",
    promptQuestion:
      typeof u.promptQuestion === "string" && u.promptQuestion
        ? u.promptQuestion
        : "Hafta sonu planım",
    promptAnswer:
      typeof u.promptAnswer === "string" && u.promptAnswer
        ? u.promptAnswer
        : "İyi bir kahve ve keyifli sohbet.",
    online: true,
    instantMatch: true,
    autoReply: `Selam! ${name} ben, kampüste denk gelmemiz güzel oldu.`,
    slides:
      Array.isArray(u.photos) && u.photos.filter((x): x is string => typeof x === "string" && x.length > 0).length > 0
        ? u.photos
            .filter((x): x is string => typeof x === "string" && x.length > 0)
            .map((img, idx) => ({
              image: img,
              caption: idx === 0 ? name : `${name} • ${idx + 1}`,
              fallbackGradient: "from-[#5A1818] via-[#2B0E11] to-[#0E0A0B]",
            }))
        : SLIDE_PRESETS[stableSlideIndex(id)],
  };
}

const ALL_INTERESTS = [
  "Gece Kahvesi",
  "Sinema",
  "Analog Fotoğraf",
  "Filtre Kahve",
  "Gece Kütüphanesi",
  "Konser",
  "Koşu",
  "İspanyolca",
  "Müzik",
];

const PROMPT_OPTIONS = [
  "Beni bir saniyede kazanan detay",
  "Finallerden sonra ilk yapacağım şey",
  "Kampüste favori köşem",
  "Hafta sonu ideal planım",
];

const INTENT_META: Record<IntentMode, { label: string; short: string }> = {
  DATING: { label: "Flört & Kıvılcım", short: "Flört" },
  STUDY_COFFEE: { label: "Kahve & Kütüphane", short: "Kahve" },
  EVENT_BUDDY: { label: "Etkinlik & Gece", short: "Etkinlik" },
};

const QUICK_OPENERS = [
  "Kampüste nasıl daha önce denk gelmedik?",
  "Kahve benden, masayı sen seç.",
  "Ortak noktalarımız fazla iyi duruyor.",
];

export default function HomePage() {
  const [authChecking, setAuthChecking] = useState(true);
  const [currentUser, setCurrentUser] = useState<DbUser | null>(null);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"email" | "otp" | "onboarding" | "app">("email");
  const [universityCode, setUniversityCode] = useState("ADU");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Onboarding
  const [obStep, setObStep] = useState<1 | 2>(1);
  const [obName, setObName] = useState("");
  const [obAge, setObAge] = useState("20");
  const [obFaculty, setObFaculty] = useState("");
  const [obDepartment, setObDepartment] = useState("");
  const [obIntent, setObIntent] = useState<IntentMode>("DATING");
  const [obBio, setObBio] = useState("");
  const [obInterests, setObInterests] = useState<string[]>(["Gece Kahvesi", "Sinema"]);
  const [obPromptQ, setObPromptQ] = useState(PROMPT_OPTIONS[0]);
  const [obPromptA, setObPromptA] = useState("");
  const [obHideSameDept, setObHideSameDept] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);

  // Ana uygulama
  const [tab, setTab] = useState<"discover" | "pulse" | "chats" | "profile">("discover");
  const [intentFilter, setIntentFilter] = useState<IntentMode | "ALL">("ALL");
  const [profiles, setProfiles] = useState<CampusProfile[]>([]);
  const [loadingDiscover, setLoadingDiscover] = useState(false);
  const [index, setIndex] = useState(0);
  const [slideIndex, setSlideIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [history, setHistory] = useState<number[]>([]);
  const [sparkCount, setSparkCount] = useState(3);
  const [savedToast, setSavedToast] = useState(false);

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingPatchRef = useRef<Partial<DbUser>>({});

  // Kampüs Notları
  const [notes, setNotes] = useState<CampusNoteItem[]>([]);
  const [termsOpen, setTermsOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);

  async function handleDeleteNote(noteId: string) {
    const res = await fetch(`/api/notes?id=${encodeURIComponent(noteId)}`, { method: "DELETE" });
    if (res.ok) {
      setNotes((prev) => prev.filter((item) => item.id !== noteId));
    }
  }

  async function handleReportNote(noteId: string) {
    const reason = window.prompt("Bu notu neden bildiriyorsun? (ör. spam, hakaret, uygunsuz içerik)");
    if (!reason || reason.trim().length < 3) return;
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetType: "NOTE", targetId: noteId, reason: reason.trim() }),
    });
    if (res.ok) {
      window.alert("Bildirimin yöneticilere iletildi.");
    }
  }
  const [noteSpot, setNoteSpot] = useState("Merkez Kütüphane");
  const [noteText, setNoteText] = useState("");
  const [postingNote, setPostingNote] = useState(false);

  // Swipe Fiziği
  const [drag, setDrag] = useState({ x: 0, y: 0, tiltSign: 1 });
  const [isDragging, setIsDragging] = useState(false);
  const [flyOut, setFlyOut] = useState<"left" | "right" | "up" | null>(null);
  const pointerRef = useRef<{
    id: number;
    startX: number;
    startY: number;
    startTime: number;
    lastX: number;
    lastY: number;
    lastTime: number;
    vx: number;
    vy: number;
    tiltSign: number;
    rect: DOMRect;
  } | null>(null);

  // Eşleşme & Gerçek Sohbet
  const [matchedProfiles, setMatchedProfiles] = useState<CampusProfile[]>([]);
  const [matchModalUser, setMatchModalUser] = useState<CampusProfile | null>(null);
  const [activeChatUser, setActiveChatUser] = useState<CampusProfile | null>(null);
  const [chatInfoOpen, setChatInfoOpen] = useState(false);
  const [messagesByChat, setMessagesByChat] = useState<Record<string, ChatMessage[]>>({});
  const [draftMessage, setDraftMessage] = useState("");
  const [typingChatKey, setTypingChatKey] = useState<string | null>(null);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  async function fetchDiscover(filterMode: IntentMode | "ALL" = intentFilter, silent = false) {
    if (!silent) setLoadingDiscover(true);
    try {
      const res = await fetch(`/api/discover?intent=${filterMode}`);
      const data = await res.json();
      if (res.ok && Array.isArray(data.candidates)) {
        const mapped = data.candidates.map((item: Record<string, unknown>) =>
          mapDbUserToCampusProfile(item)
        );
        setProfiles(mapped);
        setIndex(0);
        setSlideIndex(0);
      }
    } catch {
      // Yoksay
    } finally {
      if (!silent) setLoadingDiscover(false);
    }
  }

  async function fetchNotes() {
    try {
      const res = await fetch("/api/notes");
      const data = await res.json();
      if (res.ok && Array.isArray(data.notes)) {
        setNotes(data.notes);
      }
    } catch {
      // Yoksay
    }
  }

  async function fetchMatches() {
    try {
      const res = await fetch("/api/matches");
      const data = await res.json();
      if (res.ok && Array.isArray(data.matches)) {
        const mapped: CampusProfile[] = data.matches.map(
          (m: {
            matchId: string;
            lastMessage?: { content: string } | null;
            otherUser: Record<string, unknown>;
          }) =>
            mapDbUserToCampusProfile(m.otherUser, {
              matchId: m.matchId,
              lastMessageText: m.lastMessage?.content,
            })
        );
        setMatchedProfiles(mapped);
      }
    } catch {
      // Yoksay
    }
  }

  async function fetchMessagesForMatch(matchId: string, myUserId: string) {
    try {
      const res = await fetch(`/api/messages?matchId=${encodeURIComponent(matchId)}`);
      const data = await res.json();
      if (res.ok && Array.isArray(data.messages)) {
        const mapped: ChatMessage[] = data.messages.map(
          (msg: { id: string; senderId: string; content: string; createdAt: string }) => ({
            id: msg.id,
            sender: msg.senderId === myUserId ? "me" : "them",
            text: msg.content,
            time: formatClockTime(msg.createdAt),
          })
        );
        setMessagesByChat((prev) => ({ ...prev, [matchId]: mapped }));
      }
    } catch {
      // Yoksay
    }
  }

  // Aktif sohbet açıkken veritabanından mesajları çek ve 4 saniyede bir güncelle
  useEffect(() => {
    if (tab !== "chats" || !activeChatUser?.matchId || !currentUser?.id) return;
    const matchId = activeChatUser.matchId;
    const myId = currentUser.id;

    fetchMessagesForMatch(matchId, myId);
    const interval = setInterval(() => {
      fetchMessagesForMatch(matchId, myId);
    }, 4000);

    return () => clearInterval(interval);
  }, [tab, activeChatUser?.matchId, currentUser?.id]);

  // Yeni mesaj gelince en alta kaydır
  const activeChatKey = activeChatUser ? activeChatUser.matchId || activeChatUser.id : "";
  const activeMessagesCount = activeChatKey ? (messagesByChat[activeChatKey] || []).length : 0;
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeMessagesCount, typingChatKey]);

  useEffect(() => {
    async function loadSession() {
      try {
        const res = await fetch("/api/auth/me");
        const data = await res.json();
        if (data?.user) {
          const u: DbUser = data.user;
          setCurrentUser(u);
          setUniversityCode(u.university);
          if (u.isOnboarded) {
            setStep("app");
            fetchDiscover("ALL");
            fetchNotes();
            fetchMatches();
          } else {
            setObName(u.name || "");
            setObAge(String(u.age || 20));
            setObDepartment(u.department || "");
            setObFaculty(u.faculty || "");
            setObBio(u.bio || "");
            if (isIntentMode(u.intentMode)) setObIntent(u.intentMode);
            if (u.interests.length > 0) setObInterests(u.interests);
            if (u.promptQuestion) setObPromptQ(u.promptQuestion);
            if (u.promptAnswer) setObPromptA(u.promptAnswer);
            setObHideSameDept(u.hideSameDepartment);
            setStep("onboarding");
          }
        }
      } catch {
        // Sessiz
      } finally {
        setTimeout(() => setAuthChecking(false), 1100);
      }
    }
    loadSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hideSameDept = currentUser?.hideSameDepartment ?? obHideSameDept;
  const current = profiles[index];
  const nextCard = profiles[index + 1];

  function triggerSwipe(direction: "left" | "right" | "up") {
    if (!current || flyOut) return;
    if (direction === "up") {
      if (sparkCount <= 0) return;
      setSparkCount((s) => s - 1);
    }

    setDetailsOpen(false);
    setIsDragging(false);
    setFlyOut(direction);

    const actedProfile = current;
    const actedIndex = index;
    const dbDir = direction === "right" ? "RIGHT" : direction === "up" ? "SUPER" : "LEFT";

    if (currentUser) {
      fetch("/api/swipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toUserId: actedProfile.id, direction: dbDir }),
      })
        .then((r) => r.json())
        .then((resData) => {
          if (dbDir !== "LEFT" && resData?.matched) {
            const matchedWithId: CampusProfile = {
              ...actedProfile,
              matchId: typeof resData.matchId === "string" ? resData.matchId : undefined,
            };
            setMatchedProfiles((prev) =>
              prev.some((p) => p.id === matchedWithId.id) ? prev : [matchedWithId, ...prev]
            );
            setMatchModalUser(matchedWithId);
          }
        })
        .catch(() => {});
    }

    setTimeout(() => {
      setHistory((prev) => [...prev, actedIndex]);
      if (!currentUser && (direction === "right" || direction === "up")) {
        setMatchedProfiles((prev) =>
          prev.some((p) => p.id === actedProfile.id) ? prev : [actedProfile, ...prev]
        );
        if (actedProfile.instantMatch) {
          setMatchModalUser(actedProfile);
        }
      }
      setIndex((prev) => prev + 1);
      setSlideIndex(0);
      setFlyOut(null);
      setDrag({ x: 0, y: 0, tiltSign: 1 });
    }, 260);
  }

  const swipeActionRef = useRef(triggerSwipe);
  useEffect(() => {
    swipeActionRef.current = triggerSwipe;
  });

  const hasCurrentCard = Boolean(current);

  useEffect(() => {
    if (step !== "app" || tab !== "discover" || matchModalUser || detailsOpen || !hasCurrentCard) {
      return;
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "ArrowRight") swipeActionRef.current("right");
      if (e.key === "ArrowLeft") swipeActionRef.current("left");
      if (e.key === "ArrowUp") swipeActionRef.current("up");
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [step, tab, matchModalUser, detailsOpen, hasCurrentCard]);

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Doğrulama kodu gönderilemedi.");
      } else {
        setUniversityCode(data.universityCode);
        setStep("otp");
      }
    } catch {
      setError("Sunucu bağlantısında hata oluştu.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (otp.trim().length !== 6) {
      setError("6 haneli kodu eksiksiz gir.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code: otp }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Kod doğrulanamadı.");
      } else {
        const u: DbUser = data.user;
        setCurrentUser(u);
        setUniversityCode(u.university);
        if (u.isOnboarded) {
          setStep("app");
          fetchDiscover("ALL");
          fetchNotes();
          fetchMatches();
        } else {
          setStep("onboarding");
        }
      }
    } catch {
      setError("Doğrulama sırasında bağlantı hatası oluştu.");
    } finally {
      setLoading(false);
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
          name: obName,
          age: Number(obAge) || 20,
          faculty: obFaculty || `${universityCode} Fakültesi`,
          department: obDepartment,
          bio: obBio || `${universityCode} kampüsünde yeni insanlarla tanışmak için buradayım.`,
          intentMode: obIntent,
          interests: obInterests,
          promptQuestion: obPromptQ,
          promptAnswer: obPromptA || "İyi bir kahve ve samimi sohbet.",
          hideSameDepartment: obHideSameDept,
          isOnboarded: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Profil kaydedilemedi.");
      } else {
        setCurrentUser(data.user);
        setStep("app");
        fetchDiscover("ALL");
        fetchNotes();
        fetchMatches();
      }
    } catch {
      setError("Kaydederken bir sorun oluştu.");
    } finally {
      setSavingProfile(false);
    }
  }

  function updateLiveProfileSetting(patch: Partial<DbUser>) {
    if (!currentUser) {
      if (typeof patch.hideSameDepartment === "boolean") setObHideSameDept(patch.hideSameDepartment);
      if (Array.isArray(patch.interests)) setObInterests(patch.interests);
      return;
    }

    setCurrentUser((prev) => (prev ? { ...prev, ...patch } : prev));
    pendingPatchRef.current = { ...pendingPatchRef.current, ...patch };

    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);

    saveTimerRef.current = setTimeout(async () => {
      const payload = pendingPatchRef.current;
      pendingPatchRef.current = {};

      try {
        const res = await fetch("/api/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          setSavedToast(true);
          if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
          toastTimerRef.current = setTimeout(() => setSavedToast(false), 1500);

          if (typeof payload.hideSameDepartment === "boolean") {
            fetchDiscover(intentFilter, true);
          }
        }
      } catch {
        // Sessiz
      }
    }, 500);
  }

  async function handleCreateNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteText.trim()) return;

    if (!currentUser) {
      setNotes((prev) => [
        {
          id: createMessageId("local-note"),
          spot: noteSpot,
          content: noteText.trim(),
          createdAt: new Date().toISOString(),
          user: { name: "Sen", department: "Kampüs" },
        },
        ...prev,
      ]);
      setNoteText("");
      return;
    }

    setPostingNote(true);
    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spot: noteSpot, content: noteText.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.note) {
        setNotes((prev) => [data.note, ...prev]);
        setNoteText("");
      }
    } catch {
      // Yoksay
    } finally {
      setPostingNote(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setCurrentUser(null);
    setMatchedProfiles([]);
    setMessagesByChat({});
    setEmail("");
    setOtp("");
    setStep("email");
    setTab("discover");
    setActiveChatUser(null);
  }

  function handleRewind() {
    if (history.length === 0 || flyOut) return;
    const lastIdx = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setIndex(lastIdx);
    setSlideIndex(0);
    setDetailsOpen(false);
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (detailsOpen || flyOut || !current) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if ((e.target as HTMLElement).closest("button")) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const relY = (e.clientY - rect.top) / rect.height;
    const tiltSign = relY > 0.55 ? -0.65 : 1;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Yoksay
    }

    const now = e.timeStamp;
    pointerRef.current = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: now,
      lastX: e.clientX,
      lastY: e.clientY,
      lastTime: now,
      vx: 0,
      vy: 0,
      tiltSign,
      rect,
    };
    setIsDragging(true);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const p = pointerRef.current;
    if (!isDragging || !p || p.id !== e.pointerId) return;

    const now = e.timeStamp;
    const dt = Math.max(now - p.lastTime, 1);
    const instVx = (e.clientX - p.lastX) / dt;
    const instVy = (e.clientY - p.lastY) / dt;

    p.vx = p.vx * 0.45 + instVx * 0.55;
    p.vy = p.vy * 0.45 + instVy * 0.55;
    p.lastX = e.clientX;
    p.lastY = e.clientY;
    p.lastTime = now;

    const dx = e.clientX - p.startX;
    const dy = e.clientY - p.startY;
    const dampedY = dy > 0 ? dy * 0.28 : dy * 0.65;
    setDrag({ x: dx, y: dampedY, tiltSign: p.tiltSign });
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    const p = pointerRef.current;
    if (!isDragging || !p || p.id !== e.pointerId) return;

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Yoksay
    }

    const dx = e.clientX - p.startX;
    const dy = e.clientY - p.startY;
    const elapsed = e.timeStamp - p.startTime;
    const distance = Math.hypot(dx, dy);

    setIsDragging(false);
    pointerRef.current = null;

    if (distance < 10 && elapsed < 260 && current) {
      const relX = (e.clientX - p.rect.left) / p.rect.width;
      const relY = (e.clientY - p.rect.top) / p.rect.height;
      setDrag({ x: 0, y: 0, tiltSign: 1 });
      if (relY < 0.72) {
        if (relX < 0.45) {
          setSlideIndex((prev) => (prev > 0 ? prev - 1 : current.slides.length - 1));
        } else {
          setSlideIndex((prev) => (prev < current.slides.length - 1 ? prev + 1 : 0));
        }
      }
      return;
    }

    const swipedRight = dx > 105 || (p.vx > 0.48 && dx > 36);
    const swipedLeft = dx < -105 || (p.vx < -0.48 && dx < -36);
    const swipedUp =
      sparkCount > 0 && (dy < -115 || (p.vy < -0.55 && dy < -50)) && Math.abs(dx) < 85;

    if (swipedRight) {
      triggerSwipe("right");
    } else if (swipedLeft) {
      triggerSwipe("left");
    } else if (swipedUp) {
      triggerSwipe("up");
    } else {
      setDrag({ x: 0, y: 0, tiltSign: 1 });
    }
  }

  async function sendChatMessage(targetUser: CampusProfile, text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;

    const chatKey = targetUser.matchId || targetUser.id;
    const tempId = createMessageId("me");
    const optimisticMsg: ChatMessage = {
      id: tempId,
      sender: "me",
      text: trimmed,
      time: "Şimdi",
    };

    setMessagesByChat((prev) => ({
      ...prev,
      [chatKey]: [...(prev[chatKey] || []), optimisticMsg],
    }));
    setMatchedProfiles((prev) =>
      prev.map((p) => (p.id === targetUser.id ? { ...p, lastMessageText: trimmed } : p))
    );
    setDraftMessage("");

    // Gerçek oturum + matchId varsa veritabanına yaz
    if (currentUser && targetUser.matchId) {
      try {
        const res = await fetch("/api/messages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ matchId: targetUser.matchId, content: trimmed }),
        });
        const data = await res.json();
        if (res.ok && data.message) {
          const savedMsg: ChatMessage = {
            id: data.message.id,
            sender: "me",
            text: data.message.content,
            time: formatClockTime(data.message.createdAt),
          };
          setMessagesByChat((prev) => ({
            ...prev,
            [chatKey]: (prev[chatKey] || []).map((m) => (m.id === tempId ? savedMsg : m)),
          }));

          if (data.replyMessage) {
            setTypingChatKey(chatKey);
            setTimeout(() => {
              setTypingChatKey((curr) => (curr === chatKey ? null : curr));
              const replyObj: ChatMessage = {
                id: data.replyMessage.id,
                sender: "them",
                text: data.replyMessage.content,
                time: formatClockTime(data.replyMessage.createdAt),
              };
              setMessagesByChat((prev) => {
                const list = prev[chatKey] || [];
                if (list.some((m) => m.id === replyObj.id)) return prev;
                return { ...prev, [chatKey]: [...list, replyObj] };
              });
              setMatchedProfiles((prev) =>
                prev.map((p) =>
                  p.id === targetUser.id ? { ...p, lastMessageText: replyObj.text } : p
                )
              );
            }, 850);
          }
        }
      } catch {
        // Sessiz
      }
      return;
    }

    // Misafir modu yerel simülasyon
    setTypingChatKey(chatKey);
    setTimeout(() => {
      setTypingChatKey((curr) => (curr === chatKey ? null : curr));
      const replyId = createMessageId("them");
      setMessagesByChat((prev) => {
        const existing = prev[chatKey] || [];
        if (existing.some((m) => m.sender === "them")) return prev;
        return {
          ...prev,
          [chatKey]: [
            ...existing,
            { id: replyId, sender: "them", text: targetUser.autoReply, time: "Şimdi" },
          ],
        };
      });
    }, 1100);
  }

  const activeInterestsList = currentUser?.interests ?? obInterests;

  function toggleInterest(tag: string) {
    const next = activeInterestsList.includes(tag)
      ? activeInterestsList.filter((item) => item !== tag)
      : [...activeInterestsList, tag];
    updateLiveProfileSetting({ interests: next });
  }

  const rightProgress = Math.min(Math.max((drag.x - 18) / 95, 0), 1);
  const leftProgress = Math.min(Math.max((-drag.x - 18) / 95, 0), 1);
  const upProgress =
    sparkCount > 0 && Math.abs(drag.x) < 75 ? Math.min(Math.max((-drag.y - 24) / 90, 0), 1) : 0;
  const anyProgress = Math.max(rightProgress, leftProgress, upProgress);

  const activeSlide = current?.slides[slideIndex] || current?.slides[0];

  const cardTransform =
    flyOut === "right"
      ? "translate3d(520px, 36px, 0) rotate(24deg)"
      : flyOut === "left"
      ? "translate3d(-520px, 36px, 0) rotate(-24deg)"
      : flyOut === "up"
      ? "translate3d(0px, -580px, 0) scale(0.9)"
      : `translate3d(${drag.x}px, ${drag.y}px, 0) rotate(${drag.x * 0.052 * drag.tiltSign}deg)`;

  const cardTransition = isDragging
    ? "none"
    : flyOut
    ? "transform 0.26s cubic-bezier(0.22, 0.61, 0.36, 1), opacity 0.24s ease"
    : "transform 0.42s cubic-bezier(0.22, 1.32, 0.36, 1)";

  if (authChecking) {
    return (
      <main className="relative min-h-screen bg-[#080607] text-[#F8F4F0] flex flex-col items-center justify-center gap-3 overflow-hidden">
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-64 rounded-full bg-[#E51926]/15 blur-3xl" />
        <KampoLogo size={58} />
        <h1 className="text-xl font-bold tracking-tight mt-1">kampo</h1>
        <p className="text-[11px] tracking-[0.22em] uppercase text-[#9E8F8B]">
          Kampüs yükleniyor...
        </p>
        <div className="absolute bottom-8 text-[11px] tracking-[0.2em] lowercase text-[#7D6F6B]">
          developer <span className="text-[#FF6B4A] font-semibold">kurtulustas</span>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#080607] text-[#F8F4F0] flex items-center justify-center sm:p-5 selection:bg-[#E51926]/30">
      <style>{`
        @keyframes modalPop {
          0% { opacity: 0; transform: scale(0.92) translateY(16px); }
          100% { opacity: 1; transform: scale(1) translateY(0); }
        }
        @keyframes slideUpDrawer {
          0% { transform: translateY(100%); }
          100% { transform: translateY(0); }
        }
        .animate-modal-pop { animation: modalPop 0.32s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-drawer { animation: slideUpDrawer 0.28s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
      `}</style>

      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-120 h-72 rounded-full bg-[#E51926]/12 blur-3xl" />
        <div className="absolute -bottom-32 right-1/4 w-96 h-64 rounded-full bg-[#FF6426]/8 blur-3xl" />
      </div>

      {/* 1. GİRİŞ & .EDU.TR DOĞRULAMA EKRANI */}
      {(step === "email" || step === "otp") && (
        <section className="relative z-10 w-full max-w-96 rounded-4xl border border-white/10 bg-[#120D0F]/92 backdrop-blur-2xl p-7 shadow-[0_30px_90px_rgba(0,0,0,0.75)] space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <KampoLogo size={42} />
              <div>
                <h1 className="text-xl font-bold tracking-tight">kampo</h1>
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#A89A96]">
                  Kampüs Özel Ağı
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/6 border border-white/10 px-2.5 py-1 text-[11px] text-[#E8DDD5]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#FF4B3A]" />
              .edu.tr
            </span>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-2xl font-semibold tracking-tight leading-snug">
              Sadece gerçek öğrenciler,{" "}
              <span className="bg-linear-to-r from-[#FF3B30] via-[#FF6B35] to-[#FFBE6B] bg-clip-text text-transparent">
                sıfır sahte hesap.
              </span>
            </h2>
            <p className="text-xs text-[#A39693] leading-relaxed">
              Üniversite mailini doğrula, aynı kampüsteki insanlarla hemen eşleş.
            </p>
          </div>

          {step === "email" ? (
            <form onSubmit={handleSendOtp} className="space-y-3.5">
              <div className="relative group">
                <Mail className="w-4 h-4 text-[#8A7D7A] absolute left-4 top-1/2 -translate-y-1/2 group-focus-within:text-[#FF4536] transition" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="251001320 veya ad.soyad@stu.adu.edu.tr"
                  className="w-full rounded-2xl border border-white/10 bg-[#0A0708] py-3.5 pl-11 pr-4 text-sm text-white placeholder:text-[#665B59] outline-none focus:border-[#E51926] focus:ring-2 focus:ring-[#E51926]/20 transition"
                />
              </div>

              {email.trim().length > 0 && !email.includes("@") && (
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEmail(`${email.trim()}@stu.adu.edu.tr`)}
                    className="rounded-xl border border-[#E51926]/40 bg-[#E51926]/15 px-3 py-1.5 text-[11px] font-medium text-[#FF9B85] hover:bg-[#E51926]/25 transition"
                  >
                    + {email.trim()}@stu.adu.edu.tr
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmail(`${email.trim()}@adu.edu.tr`)}
                    className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] text-[#BEB1AC] hover:text-white transition"
                  >
                    @adu.edu.tr
                  </button>
                </div>
              )}

              <div className="flex items-center justify-between text-[11px] text-[#8E807C] px-1">
                <span>Devam ederek kuralları kabul etmiş olursun.</span>
                <button
                  type="button"
                  onClick={() => setTermsOpen(true)}
                  className="text-[#FF7A59] hover:underline inline-flex items-center gap-1"
                >
                  <KampoFileIcon className="w-3 h-3" /> Sözleşme & KVKK
                </button>
              </div>
              <TermsModal open={termsOpen} onClose={() => setTermsOpen(false)} />

              {error && (
                <p className="rounded-xl bg-[#E51926]/15 border border-[#E51926]/35 px-3 py-2 text-xs text-[#FF8C7A]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-2xl bg-linear-to-r from-[#D91424] via-[#F23426] to-[#FF6B2B] py-3.5 text-sm font-semibold text-white flex items-center justify-center gap-2 shadow-[0_12px_32px_rgba(229,25,38,0.38)] hover:brightness-110 active:scale-[0.98] transition disabled:opacity-50"
              >
                <span>{loading ? "Kod hazırlanıyor..." : "Doğrulama Kodu Al"}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setStep("app");
                  fetchDiscover("ALL");
                  fetchNotes();
                }}
                className="w-full rounded-2xl border border-white/10 bg-white/3 py-3 text-xs font-medium text-[#C2B5B0] hover:text-white hover:bg-white/6 transition"
              >
                Giriş yapmadan Keşfet&apos;i incele
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="rounded-2xl bg-white/4 border border-white/10 p-3.5 text-xs text-[#C2B5B0]">
                <span className="text-[#FF6B4A] font-semibold">{universityCode}</span> kampüsü
                tanımlandı. <strong className="text-white">{email}</strong> adresine gönderdiğimiz 6 haneli doğrulama kodunu aşağıya gir. (Gelen kutusu veya Spam klasörünü kontrol et.)
              </div>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                placeholder="• • • • • •"
                className="w-full rounded-2xl border border-white/15 bg-[#0A0708] py-3.5 px-4 text-center text-xl tracking-[0.45em] font-semibold outline-none focus:border-[#E51926] transition"
              />
              {error && (
                <p className="rounded-xl bg-[#E51926]/15 border border-[#E51926]/35 px-3 py-2 text-xs text-[#FF8C7A]">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-2xl bg-linear-to-r from-[#D91424] via-[#F23426] to-[#FF6B2B] py-3.5 text-sm font-semibold text-white shadow-[0_12px_32px_rgba(229,25,38,0.38)] disabled:opacity-50"
              >
                {loading ? "Doğrulanıyor..." : "Kampüse Gir"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep("email");
                  setOtp("");
                  setError(null);
                }}
                className="w-full text-xs text-[#8A7D7A] hover:text-white"
              >
                Farklı bir mail dene
              </button>
            </form>
          )}
        </section>
      )}

      {/* 2. İLK GİRİŞ PROFİL KURULUMU */}
      {step === "onboarding" && (
        <section className="relative z-10 w-full max-w-100 rounded-4xl border border-white/10 bg-[#120D0F]/95 backdrop-blur-2xl p-6 shadow-[0_30px_90px_rgba(0,0,0,0.8)] space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <KampoLogo size={36} />
              <div>
                <h2 className="text-base font-bold">Kampüs Kartını Oluştur</h2>
                <p className="text-[11px] text-[#A89A96]">
                  {universityCode} • Adım {obStep}/2
                </p>
              </div>
            </div>
            <div className="flex gap-1.5">
              <span className="w-6 h-1.5 rounded-full bg-[#E51926]" />
              <span
                className={`w-6 h-1.5 rounded-full ${
                  obStep === 2 ? "bg-[#FF6B2B]" : "bg-white/15"
                }`}
              />
            </div>
          </div>

          <form onSubmit={handleCompleteOnboarding} className="space-y-4">
            {obStep === 1 ? (
              <div className="space-y-3.5">
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="col-span-2 space-y-1">
                    <label className="text-[11px] text-[#B8A9A4]">Adın</label>
                    <input
                      type="text"
                      required
                      value={obName}
                      onChange={(e) => setObName(e.target.value)}
                      placeholder="Örn. Kurtuluş"
                      className="w-full rounded-xl border border-white/10 bg-[#0A0708] px-3.5 py-2.5 text-sm outline-none focus:border-[#E51926]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-[#B8A9A4]">Yaş</label>
                    <input
                      type="number"
                      min={17}
                      max={35}
                      value={obAge}
                      onChange={(e) => setObAge(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#0A0708] px-3.5 py-2.5 text-sm outline-none focus:border-[#E51926]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] text-[#B8A9A4]">Fakülte</label>
                  <input
                    type="text"
                    value={obFaculty}
                    onChange={(e) => setObFaculty(e.target.value)}
                    placeholder="Örn. Tıp Fakültesi"
                    className="w-full rounded-xl border border-white/10 bg-[#0A0708] px-3.5 py-2.5 text-sm outline-none focus:border-[#E51926]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] text-[#B8A9A4]">Bölüm</label>
                  <input
                    type="text"
                    required
                    value={obDepartment}
                    onChange={(e) => setObDepartment(e.target.value)}
                    placeholder="Örn. Tıp • 2. Sınıf"
                    className="w-full rounded-xl border border-white/10 bg-[#0A0708] px-3.5 py-2.5 text-sm outline-none focus:border-[#E51926]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] text-[#B8A9A4]">Kampo&apos;da ne arıyorsun?</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["DATING", "STUDY_COFFEE", "EVENT_BUDDY"] as const).map((mode) => (
                      <button
                        type="button"
                        key={mode}
                        onClick={() => setObIntent(mode)}
                        className={`rounded-xl border py-2.5 px-2 text-xs font-medium transition ${
                          obIntent === mode
                            ? "border-[#E51926] bg-[#E51926]/20 text-white"
                            : "border-white/10 bg-white/3 text-[#9E8F8B]"
                        }`}
                      >
                        {INTENT_META[mode].short}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-white/3 p-3 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold">Kendi bölümümü gizle</div>
                    <div className="text-[10px] text-[#9E8F8B]">
                      Sınıf arkadaşların seni Keşfet&apos;te görmez
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setObHideSameDept(!obHideSameDept)}
                    className={`h-6 w-11 rounded-full p-0.5 transition ${
                      obHideSameDept ? "bg-[#E51926]" : "bg-white/15"
                    }`}
                  >
                    <div
                      className={`h-5 w-5 rounded-full bg-white transition ${
                        obHideSameDept ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                {error && <p className="text-xs text-[#FF8C7A]">{error}</p>}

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
                  className="w-full rounded-2xl bg-linear-to-r from-[#D91424] to-[#FF6B2B] py-3 text-sm font-semibold text-white"
                >
                  Sonraki Adım
                </button>
              </div>
            ) : (
              <div className="space-y-3.5">
                <div className="space-y-1.5">
                  <label className="text-[11px] text-[#B8A9A4]">
                    İlgi Alanların ({obInterests.length} seçili)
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
                              prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]
                            )
                          }
                          className={`rounded-xl border py-2 px-1.5 text-[11px] font-medium transition ${
                            active
                              ? "border-[#E51926] bg-[#E51926]/20 text-white"
                              : "border-white/10 bg-white/2 text-[#9E8F8B]"
                          }`}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] text-[#B8A9A4]">Buz Kırıcı Soru</label>
                  <select
                    value={obPromptQ}
                    onChange={(e) => setObPromptQ(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#0A0708] px-3 py-2 text-xs text-white outline-none focus:border-[#E51926]"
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
                    placeholder="Kısa ve net cevabın..."
                    className="w-full rounded-xl border border-white/10 bg-[#0A0708] px-3 py-2.5 text-xs outline-none focus:border-[#E51926] mt-1.5"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] text-[#B8A9A4]">Kısa Bio</label>
                  <textarea
                    rows={2}
                    value={obBio}
                    onChange={(e) => setObBio(e.target.value)}
                    placeholder="Kampüste seni nerede bulabiliriz?"
                    className="w-full rounded-xl border border-white/10 bg-[#0A0708] px-3 py-2 text-xs outline-none focus:border-[#E51926] resize-none"
                  />
                </div>

                {error && <p className="text-xs text-[#FF8C7A]">{error}</p>}

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setObStep(1)}
                    className="rounded-2xl border border-white/10 bg-white/4 py-3 text-xs font-medium text-[#BEB1AC]"
                  >
                    Geri
                  </button>
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="col-span-2 rounded-2xl bg-linear-to-r from-[#D91424] via-[#F23426] to-[#FF6B2B] py-3 text-sm font-semibold text-white shadow-[0_10px_28px_rgba(229,25,38,0.35)] disabled:opacity-50"
                  >
                    {savingProfile ? "Kaydediliyor..." : "Kampüse Başla"}
                  </button>
                </div>
              </div>
            )}
          </form>
        </section>
      )}

      {/* 3. ANA MOBİL UYGULAMA ÇERÇEVESİ */}
      {step === "app" && (
        <section className="relative z-10 w-full max-w-104 h-dvh sm:h-208 sm:rounded-4xl border-x sm:border border-white/10 bg-[#0E0A0B] flex flex-col justify-between overflow-hidden shadow-[0_32px_100px_rgba(0,0,0,0.85)]">
          {/* EŞLEŞME KUTLAMA EKRANI */}
          {matchModalUser && (
            <div className="absolute inset-0 z-40 bg-[#090607]/95 backdrop-blur-xl p-6 flex flex-col items-center justify-between text-center animate-modal-pop overflow-hidden">
              <div className="pointer-events-none absolute inset-0">
                <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-72 h-72 rounded-full bg-linear-to-tr from-[#E51926]/35 via-[#FF5E24]/25 to-[#FFC355]/20 blur-3xl" />
              </div>

              <div className="relative z-10 pt-5 space-y-2">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-[#FF4B3A]/40 bg-[#E51926]/15 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#FF8C73]">
                  <Sparkles className="w-3.5 h-3.5" />
                  Eşleşme Yakalandı
                </div>
                <h2 className="text-4xl font-extrabold tracking-tight bg-linear-to-r from-[#FFF5EB] via-[#FFB380] to-[#FF3B2F] bg-clip-text text-transparent">
                  %{matchModalUser.matchScore} Uyum
                </h2>
                <p className="text-xs text-[#BEB1AC]">
                  Sen ve <span className="text-white font-semibold">{matchModalUser.name}</span>{" "}
                  aynı frekanstasınız.
                </p>
              </div>

              <div className="relative z-10 flex items-center justify-center my-2">
                <div className="w-28 h-28 rounded-full border-2 border-[#E51926] bg-linear-to-br from-[#2B1517] to-[#120B0C] flex items-center justify-center text-lg font-bold shadow-[0_0_40px_rgba(229,25,38,0.35)] -mr-4">
                  {currentUser?.name?.[0] || "Sen"}
                </div>
                <div className="z-20 ring-4 ring-[#090607] rounded-[30%]">
                  <KampoLogo size={50} />
                </div>
                <div className="w-28 h-28 rounded-full border-2 border-[#FF7A2F] overflow-hidden bg-[#1D1214] shadow-[0_0_40px_rgba(255,122,47,0.35)] -ml-4">
                  {!failedImages[`modal-${matchModalUser.id}`] ? (
                    <img
                      src={matchModalUser.slides[0].image}
                      alt={matchModalUser.name}
                      onError={() =>
                        setFailedImages((prev) => ({
                          ...prev,
                          [`modal-${matchModalUser.id}`]: true,
                        }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-2xl font-bold text-[#FF9B66]">
                      {matchModalUser.name[0]}
                    </div>
                  )}
                </div>
              </div>

              <div className="relative z-10 w-full space-y-3 pb-3">
                <div className="space-y-1.5">
                  <p className="text-[11px] uppercase tracking-wider text-[#9A8C88]">
                    Tek dokunuşla başlat
                  </p>
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {QUICK_OPENERS.map((opener) => (
                      <button
                        key={opener}
                        onClick={() => {
                          const target = matchModalUser;
                          setMatchModalUser(null);
                          setActiveChatUser(target);
                          setChatInfoOpen(false);
                          setTab("chats");
                          sendChatMessage(target, opener);
                        }}
                        className="rounded-full border border-white/12 bg-white/6 px-3 py-1.5 text-[11px] text-[#F2E9E4] hover:border-[#E51926]/60 hover:bg-[#E51926]/15 transition"
                      >
                        {opener}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => {
                    const target = matchModalUser;
                    setMatchModalUser(null);
                    setActiveChatUser(target);
                    setChatInfoOpen(false);
                    setTab("chats");
                  }}
                  className="w-full rounded-2xl bg-linear-to-r from-[#D91424] via-[#F23426] to-[#FF6B2B] py-3.5 text-sm font-semibold text-white shadow-[0_12px_32px_rgba(229,25,38,0.4)] hover:brightness-110 transition"
                >
                  Sohbete Geç
                </button>
                <button
                  onClick={() => setMatchModalUser(null)}
                  className="w-full py-2 text-xs text-[#9E8F8B] hover:text-white transition"
                >
                  Keşfetmeye devam et
                </button>
              </div>
            </div>
          )}

          {/* ÜST BAŞLIK ÇUBUĞU */}
          <header className="px-5 pt-4 pb-3 flex items-center justify-between border-b border-white/6 bg-[#0E0A0B]/95 backdrop-blur-md z-20">
            <div className="flex items-center gap-2.5">
              <KampoLogo size={34} />
              <span className="font-bold text-lg tracking-tight">kampo</span>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 border border-white/10 px-2.5 py-1 text-[11px] font-medium text-[#E8DDD5]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF3B30] animate-pulse" />
              {universityCode} • Canlı
            </span>
          </header>

          {/* ORTA İÇERİK */}
          <div className="flex-1 relative flex flex-col overflow-hidden">
            {/* SEKME 1: KEŞFET */}
            {tab === "discover" && (
              <div className="flex-1 px-4 pt-3 pb-3 flex flex-col justify-between gap-3 overflow-hidden">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {(["ALL", "DATING", "STUDY_COFFEE", "EVENT_BUDDY"] as const).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => {
                        setIntentFilter(mode);
                        setDetailsOpen(false);
                        fetchDiscover(mode);
                      }}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                        intentFilter === mode
                          ? "bg-linear-to-r from-[#D91424] to-[#FF5E24] text-white shadow-[0_6px_18px_rgba(229,25,38,0.32)]"
                          : "bg-white/4 text-[#9E908C] border border-white/7 hover:text-white"
                      }`}
                    >
                      {mode === "ALL" ? "Tümü" : INTENT_META[mode].short}
                    </button>
                  ))}
                </div>

                {/* SÜRÜKLENEBİLİR KART YIĞINI */}
                <div className="relative flex-1 min-h-0">
                  {loadingDiscover ? (
                    <div className="h-full rounded-3xl border border-white/10 bg-[#140E10] flex flex-col items-center justify-center gap-2.5">
                      <KampoLogo size={44} />
                      <span className="text-xs text-[#9E8F8B]">Kampüs profilleri getiriliyor...</span>
                    </div>
                  ) : current ? (
                    <>
                      {nextCard && (
                        <div
                          className="absolute inset-0 rounded-3xl overflow-hidden border border-white/7 bg-[#181113] pointer-events-none"
                          style={{
                            transform: `scale(${0.93 + anyProgress * 0.07}) translateY(${
                              14 - anyProgress * 14
                            }px)`,
                            opacity: 0.42 + anyProgress * 0.55,
                            transition: isDragging
                              ? "none"
                              : "transform 0.36s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.3s ease",
                          }}
                        >
                          {!failedImages[`next-${nextCard.id}`] ? (
                            <img
                              src={nextCard.slides[0].image}
                              alt={nextCard.name}
                              onError={() =>
                                setFailedImages((prev) => ({
                                  ...prev,
                                  [`next-${nextCard.id}`]: true,
                                }))
                              }
                              className="w-full h-full object-cover opacity-75"
                            />
                          ) : (
                            <div
                              className={`w-full h-full bg-linear-to-b ${nextCard.slides[0].fallbackGradient}`}
                            />
                          )}
                          <div className="absolute inset-0 bg-linear-to-t from-[#0A0708] via-black/30 to-transparent" />
                        </div>
                      )}

                      <div
                        onPointerDown={handlePointerDown}
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerUp}
                        onPointerCancel={handlePointerUp}
                        style={{
                          transform: cardTransform,
                          transition: cardTransition,
                          opacity: flyOut ? 0 : 1,
                          touchAction: "none",
                          willChange: "transform",
                        }}
                        className="absolute inset-0 rounded-3xl overflow-hidden border border-white/12 bg-[#161012] shadow-[0_24px_60px_rgba(0,0,0,0.75)] select-none cursor-grab active:cursor-grabbing"
                      >
                        {activeSlide && !failedImages[`${current.id}-${slideIndex}`] ? (
                          <img
                            src={activeSlide.image}
                            alt={current.name}
                            draggable={false}
                            onError={() =>
                              setFailedImages((prev) => ({
                                ...prev,
                                [`${current.id}-${slideIndex}`]: true,
                              }))
                            }
                            className="w-full h-full object-cover pointer-events-none"
                          />
                        ) : (
                          <div
                            className={`w-full h-full bg-linear-to-b ${
                              activeSlide?.fallbackGradient || "from-[#5A1818] to-[#0E0A0B]"
                            } flex items-center justify-center pointer-events-none`}
                          >
                            <span className="text-7xl font-black text-white/20">
                              {current.name[0]}
                            </span>
                          </div>
                        )}

                        {rightProgress > 0 && (
                          <div
                            style={{ opacity: rightProgress * 0.42 }}
                            className="pointer-events-none absolute inset-0 z-10 bg-linear-to-tr from-[#E51926]/80 via-[#FF5E24]/30 to-transparent"
                          />
                        )}
                        {leftProgress > 0 && (
                          <div
                            style={{ opacity: leftProgress * 0.5 }}
                            className="pointer-events-none absolute inset-0 z-10 bg-linear-to-tl from-[#09080A] via-[#1B181C]/65 to-transparent"
                          />
                        )}
                        {upProgress > 0 && (
                          <div
                            style={{ opacity: upProgress * 0.45 }}
                            className="pointer-events-none absolute inset-0 z-10 bg-linear-to-t from-[#FF9B3D]/70 via-[#FF4522]/25 to-transparent"
                          />
                        )}

                        <div className="absolute inset-x-0 top-0 z-20 p-3.5 bg-linear-to-b from-black/75 via-black/30 to-transparent space-y-2.5 pointer-events-none">
                          <div className="flex gap-1.5">
                            {current.slides.map((_, i) => (
                              <div
                                key={i}
                                className="h-1 flex-1 rounded-full bg-white/25 overflow-hidden"
                              >
                                <div
                                  className={`h-full rounded-full transition-all duration-300 ${
                                    i <= slideIndex
                                      ? "w-full bg-linear-to-r from-[#E51926] to-[#FF9B4D]"
                                      : "w-0"
                                  }`}
                                />
                              </div>
                            ))}
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/50 backdrop-blur-md border border-white/15 px-3 py-1 text-[11px] font-medium text-white">
                              {current.online && (
                                <span className="w-1.5 h-1.5 rounded-full bg-[#FF4536]" />
                              )}
                              {INTENT_META[current.intent].label}
                            </span>

                            <span className="rounded-full bg-linear-to-r from-[#D91424]/92 to-[#FF6B2B]/92 px-2.5 py-1 text-[11px] font-bold text-white shadow-md">
                              %{current.matchScore} Uyum
                            </span>
                          </div>
                        </div>

                        {rightProgress > 0.05 && (
                          <div
                            style={{
                              opacity: rightProgress,
                              transform: `rotate(-12deg) scale(${0.82 + rightProgress * 0.22})`,
                            }}
                            className="pointer-events-none absolute top-20 left-5 z-30 rounded-xl border-2 border-[#FF4D36] bg-[#D91424]/30 backdrop-blur-md px-3.5 py-1 text-base font-black tracking-[0.2em] text-[#FFE0D1]"
                          >
                            BEĞEN
                          </div>
                        )}
                        {leftProgress > 0.05 && (
                          <div
                            style={{
                              opacity: leftProgress,
                              transform: `rotate(12deg) scale(${0.82 + leftProgress * 0.22})`,
                            }}
                            className="pointer-events-none absolute top-20 right-5 z-30 rounded-xl border-2 border-white/65 bg-black/55 backdrop-blur-md px-3.5 py-1 text-base font-black tracking-[0.2em] text-white/95"
                          >
                            GEÇ
                          </div>
                        )}
                        {upProgress > 0.1 && (
                          <div
                            style={{
                              opacity: upProgress,
                              transform: `scale(${0.85 + upProgress * 0.2})`,
                            }}
                            className="pointer-events-none absolute bottom-36 left-1/2 -translate-x-1/2 z-30 rounded-xl border-2 border-[#FFB35C] bg-[#FF6B2B]/35 backdrop-blur-md px-4 py-1 text-sm font-black tracking-[0.2em] text-[#FFF1DB]"
                          >
                            SÜPER KIVILCIM
                          </div>
                        )}

                        <div className="absolute inset-x-0 bottom-0 z-20 p-5 pt-20 bg-linear-to-t from-[#090607] via-[#090607]/88 to-transparent space-y-2.5">
                          <div className="flex items-end justify-between gap-2">
                            <div className="pointer-events-none">
                              <div className="flex items-baseline gap-2">
                                <h2 className="text-3xl font-bold leading-none tracking-tight text-white">
                                  {current.name}
                                </h2>
                                <span className="text-2xl font-light text-[#E5D7D0]">
                                  {current.age}
                                </span>
                              </div>
                              <p className="text-xs text-[#D1C3BD] mt-1 font-medium">
                                {current.department}
                              </p>
                              <div className="flex items-center gap-1 text-[11px] text-[#A89A95] mt-0.5">
                                <MapPin className="w-3 h-3 text-[#FF5733]" />
                                <span>{current.distance}</span>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDetailsOpen(true);
                              }}
                              aria-label="Profil detaylarını aç"
                              className="w-10 h-10 rounded-full bg-white/10 backdrop-blur-md border border-white/15 flex items-center justify-center text-white hover:bg-white/20 transition active:scale-95"
                            >
                              <ChevronUp className="w-5 h-5" />
                            </button>
                          </div>

                          <div className="flex flex-wrap gap-1.5 pt-0.5 pointer-events-none">
                            {current.commonInterests.map((tag) => (
                              <span
                                key={tag}
                                className="rounded-full bg-white/8 backdrop-blur-md border border-white/10 px-2.5 py-1 text-[11px] text-[#F5EBE4]"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>

                        {detailsOpen && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="absolute inset-x-0 bottom-0 z-30 max-h-[82%] rounded-t-3xl bg-[#140E10]/96 backdrop-blur-2xl border-t border-white/15 p-5 overflow-y-auto space-y-4 animate-drawer"
                          >
                            <div className="flex items-center justify-between">
                              <div>
                                <h3 className="text-xl font-bold">
                                  {current.name}, {current.age}
                                </h3>
                                <p className="text-xs text-[#B8A9A4]">
                                  {current.faculty} • {current.department}
                                </p>
                              </div>
                              <button
                                onClick={() => setDetailsOpen(false)}
                                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>

                            <div className="rounded-2xl bg-white/4 border border-white/10 p-3.5 space-y-2">
                              <div className="flex items-center justify-between text-xs">
                                <span className="text-[#C8B9B4]">Kampüs & İlgi Uyumu</span>
                                <span className="font-bold text-[#FF6B4A]">
                                  %{current.matchScore}
                                </span>
                              </div>
                              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                                <div
                                  style={{ width: `${current.matchScore}%` }}
                                  className="h-full rounded-full bg-linear-to-r from-[#D91424] via-[#F23426] to-[#FFB35C]"
                                />
                              </div>
                              <p className="text-[11px] text-[#9E8F8B]">
                                {current.commonInterests.length} ortak ilgi alanı:{" "}
                                {current.commonInterests.join(" • ")}
                              </p>
                            </div>

                            <p className="text-sm text-[#EDE3DD] leading-relaxed">{current.bio}</p>

                            <div className="rounded-2xl border border-[#E51926]/30 bg-linear-to-br from-[#E51926]/12 to-transparent p-3.5 space-y-1">
                              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#FF7A59]">
                                {current.promptQuestion}
                              </div>
                              <p className="text-xs text-[#F5ECE6] leading-relaxed">
                                {current.promptAnswer}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="h-full rounded-3xl border border-white/10 bg-linear-to-b from-[#1A1114] to-[#0E0A0B] p-6 flex flex-col items-center justify-center text-center space-y-4">
                      <KampoLogo size={56} />
                      <div className="space-y-1">
                        <h3 className="text-lg font-bold">Şimdilik tüm profilleri gezdin</h3>
                        <p className="text-xs text-[#9E8F8B] max-w-60">
                          Yeni öğrenciler geldikçe veya filtreyi değiştirdikçe burada görünür.
                        </p>
                      </div>
                      <button
                        onClick={() => fetchDiscover(intentFilter)}
                        className="rounded-2xl bg-linear-to-r from-[#D91424] to-[#FF6B2B] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_10px_24px_rgba(229,25,38,0.35)]"
                      >
                        Kampüsü Yenile
                      </button>
                    </div>
                  )}
                </div>

                {current && (
                  <div className="flex items-center justify-center gap-3.5 pt-0.5 pb-1">
                    <button
                      onClick={handleRewind}
                      disabled={history.length === 0}
                      aria-label="Geri al"
                      className="w-11 h-11 rounded-full bg-white/4 border border-white/10 flex items-center justify-center text-[#C4B4AE] hover:text-white hover:border-white/25 disabled:opacity-30 transition active:scale-90"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => triggerSwipe("left")}
                      aria-label="Geç"
                      style={{
                        transform: `scale(${1 + leftProgress * 0.16})`,
                        borderColor: leftProgress > 0.15 ? "rgba(255,255,255,0.55)" : undefined,
                      }}
                      className="w-14 h-14 rounded-full bg-[#171113] border border-white/12 flex items-center justify-center text-[#C9BBB6] hover:text-white transition-transform duration-150 active:scale-90 shadow-lg"
                    >
                      <X className="w-6 h-6" />
                    </button>

                    <button
                      onClick={() => triggerSwipe("right")}
                      aria-label="Beğen"
                      style={{
                        transform: `scale(${1 + rightProgress * 0.16})`,
                      }}
                      className="w-16 h-16 rounded-full bg-linear-to-tr from-[#D91424] via-[#F23426] to-[#FF7B29] flex items-center justify-center text-white shadow-[0_12px_34px_rgba(229,25,38,0.5)] hover:scale-105 transition-transform duration-150 active:scale-90"
                    >
                      <Heart className="w-7 h-7 fill-current" />
                    </button>

                    <button
                      onClick={() => triggerSwipe("up")}
                      disabled={sparkCount <= 0}
                      aria-label="Süper Kıvılcım"
                      style={{
                        transform: `scale(${1 + upProgress * 0.18})`,
                      }}
                      className="relative w-11 h-11 rounded-full bg-[#FF7A2F]/12 border border-[#FF7A2F]/40 flex items-center justify-center text-[#FFA24B] hover:bg-[#FF7A2F]/22 disabled:opacity-35 transition-transform duration-150 active:scale-90"
                    >
                      <Zap className="w-4 h-4 fill-current" />
                      <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#E51926] text-[9px] font-bold text-white flex items-center justify-center">
                        {sparkCount}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* SEKME 2: KAMPÜS NABZI & GERÇEK NOTLAR */}
            {tab === "pulse" && (
              <div className="flex-1 p-5 space-y-4 overflow-y-auto">
                <div className="rounded-3xl border border-[#E51926]/35 bg-linear-to-br from-[#D91424]/25 via-[#241114] to-[#120C0E] p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#FF8C73]">
                      <GlassesIcon className="w-4 h-4" />
                      21.00 Kör Eşleşme
                    </span>
                    <BlindCountdownBadge />
                  </div>
                  <p className="text-xs text-[#C8B9B4] leading-relaxed">
                    Akşam dokuzda aynı kampüsten biriyle 10 dakika fotoğrafsız sohbet açılır.
                  </p>
                </div>

                <form
                  onSubmit={handleCreateNote}
                  className="rounded-2xl border border-white/10 bg-white/3 p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#F5EBE4]">Kampüse Not Bırak</span>
                    <select
                      value={noteSpot}
                      onChange={(e) => setNoteSpot(e.target.value)}
                      className="rounded-lg border border-white/10 bg-[#090607] px-2.5 py-1 text-[11px] text-[#FF8C73] outline-none"
                    >
                      <option value="Merkez Kütüphane">Merkez Kütüphane</option>
                      <option value="Öğrenci Kafe">Öğrenci Kafe</option>
                      <option value="Fakülte Bahçesi">Fakülte Bahçesi</option>
                      <option value="Spor Salonu">Spor Salonu</option>
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={240}
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      placeholder="Kampüste birine selam veya kahve daveti yaz..."
                      className="flex-1 rounded-xl border border-white/10 bg-[#090607] px-3 py-2 text-xs text-white placeholder:text-[#786A66] outline-none focus:border-[#E51926]"
                    />
                    <button
                      type="submit"
                      disabled={postingNote}
                      className="rounded-xl bg-linear-to-r from-[#D91424] to-[#FF6B2B] px-3.5 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      {postingNote ? "..." : "Paylaş"}
                    </button>
                  </div>
                </form>

                <div className="space-y-2.5">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[#B8A9A4]">
                    Kampüs Duvarı • {universityCode} ({notes.length})
                  </h2>

                  {notes.length === 0 ? (
                    <div className="rounded-2xl border border-white/8 bg-white/2 p-4 text-center text-xs text-[#9E8F8B]">
                      Henüz not bırakılmamış. İlk notu sen yaz!
                    </div>
                  ) : (
                    notes.map((n) => {
                      const noteUser = n.user as { id?: string; name?: string | null; role?: string; photos?: string[] } | undefined;
                      const canDelete = Boolean(
                        currentUser &&
                          (currentUser.role === "ADMIN" ||
                            currentUser.id === n.userId ||
                            currentUser.id === noteUser?.id)
                      );
                      return (
                        <div
                          key={n.id}
                          className="rounded-2xl border border-white/8 bg-white/3 p-4 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-semibold text-[#FF7A59]">{n.spot}</span>
                            <div className="flex items-center gap-2">
                              {noteUser?.photos?.[0] && (
                                <img
                                  src={noteUser.photos[0]}
                                  alt=""
                                  className="w-5 h-5 rounded-full object-cover border border-white/15"
                                />
                              )}
                              <span className="text-[#8E807C] flex items-center gap-1">
                                {noteUser?.name || "Kampüs Öğrencisi"}
                                {noteUser?.role === "ADMIN" && (
                                  <span className="rounded bg-[#E51926]/25 px-1.5 py-0.5 text-[9px] font-bold text-[#FF8C7A]">
                                    ADMIN
                                  </span>
                                )}
                              </span>
                              {canDelete ? (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteNote(n.id)}
                                  className="text-red-400/80 hover:text-red-300 p-1 rounded-lg hover:bg-red-500/10 transition"
                                  title="Notu Sil"
                                >
                                  <KampoTrashIcon className="w-3.5 h-3.5" />
                                </button>
                              ) : (
                                currentUser && (
                                  <button
                                    type="button"
                                    onClick={() => handleReportNote(n.id)}
                                    className="text-[#8E807C] hover:text-[#FF7A59] p-1 rounded-lg hover:bg-white/5 transition"
                                    title="Notu Bildir"
                                  >
                                    <KampoFlagIcon className="w-3 h-3" />
                                  </button>
                                )
                              )}
                            </div>
                          </div>
                          <p className="text-xs text-[#EDE3DD] leading-relaxed">{n.content}</p>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* SEKME 3: SOHBET & KALICI EŞLEŞMELER */}
            {tab === "chats" && (
              <div className="flex-1 flex flex-col overflow-hidden">
                {activeChatUser ? (
                  <div className="flex-1 flex flex-col justify-between overflow-hidden">
                    <div className="px-4 py-3 border-b border-white/7 bg-[#130D0F] flex items-center justify-between">
                      <button
                        onClick={() => {
                          setActiveChatUser(null);
                          setChatInfoOpen(false);
                        }}
                        className="flex items-center gap-1 text-xs text-[#BEB1AC] hover:text-white"
                      >
                        <ChevronLeft className="w-4 h-4" />
                        <span>Geri</span>
                      </button>

                      <div className="flex items-center gap-2.5">
                        <div className="relative w-9 h-9 rounded-full overflow-hidden border border-[#E51926]/65 bg-[#241619]">
                          {!failedImages[`chat-${activeChatUser.id}`] ? (
                            <img
                              src={activeChatUser.slides[0].image}
                              alt={activeChatUser.name}
                              onError={() =>
                                setFailedImages((prev) => ({
                                  ...prev,
                                  [`chat-${activeChatUser.id}`]: true,
                                }))
                              }
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs font-bold text-[#FF8C73]">
                              {activeChatUser.name[0]}
                            </div>
                          )}
                          {activeChatUser.online && (
                            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#FF4536] ring-2 ring-[#130D0F]" />
                          )}
                        </div>
                        <div>
                          <div className="text-sm font-semibold leading-tight">
                            {activeChatUser.name}
                          </div>
                          <div className="text-[10px] text-[#FF8C73]">
                            %{activeChatUser.matchScore} Uyum •{" "}
                            {activeChatUser.commonInterests.length} ortak ilgi
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setChatInfoOpen((v) => !v)}
                        aria-label="Sohbet bilgisi"
                        className="p-1 text-[#8E807C] hover:text-white transition"
                      >
                        <Info className="w-4 h-4" />
                      </button>
                    </div>

                    {chatInfoOpen && (
                      <div className="px-4 py-2.5 border-b border-white/7 bg-white/3 text-[11px] text-[#C8B9B4] flex items-center justify-between gap-2">
                        <span>
                          {activeChatUser.faculty} • {activeChatUser.department}
                        </span>
                        <span className="text-[#FF8C73] shrink-0">{activeChatUser.distance}</span>
                      </div>
                    )}

                    <div className="flex-1 p-4 space-y-2.5 overflow-y-auto">
                      <div className="text-center text-[10px] uppercase tracking-widest text-[#7D6F6B] py-1">
                        Kampo Eşleşmesi
                      </div>

                      {(messagesByChat[activeChatKey] || []).length === 0 && (
                        <div className="rounded-2xl border border-white/7 bg-white/3 p-4 text-center space-y-2">
                          <Coffee className="w-5 h-5 text-[#FF6B4A] mx-auto" />
                          <p className="text-xs text-[#BEB1AC]">
                            İlk mesajı sen at. Ortak noktanız:{" "}
                            <span className="text-white font-medium">
                              {activeChatUser.commonInterests[0]}
                            </span>
                          </p>
                        </div>
                      )}

                      {(messagesByChat[activeChatKey] || []).map((msg) => (
                        <div
                          key={msg.id}
                          className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                            msg.sender === "me"
                              ? "ml-auto rounded-br-sm bg-linear-to-r from-[#D91424] via-[#F23426] to-[#FF6B2B] text-white shadow-[0_6px_20px_rgba(229,25,38,0.28)]"
                              : "rounded-bl-sm bg-[#1B1316] border border-white/10 text-[#F2E9E4]"
                          }`}
                        >
                          <p>{msg.text}</p>
                          <span className="block text-[9px] opacity-70 mt-1 text-right">
                            {msg.time}
                          </span>
                        </div>
                      ))}

                      {typingChatKey === activeChatKey && (
                        <div className="inline-flex items-center gap-1 rounded-2xl bg-[#1B1316] border border-white/10 px-3.5 py-2.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B4A] animate-bounce" />
                          <span
                            className="w-1.5 h-1.5 rounded-full bg-[#FF6B4A] animate-bounce"
                            style={{ animationDelay: "0.15s" }}
                          />
                          <span
                            className="w-1.5 h-1.5 rounded-full bg-[#FF6B4A] animate-bounce"
                            style={{ animationDelay: "0.3s" }}
                          />
                        </div>
                      )}
                      <div ref={chatBottomRef} />
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        sendChatMessage(activeChatUser, draftMessage);
                      }}
                      className="p-3 border-t border-white/7 bg-[#110C0E] flex items-center gap-2"
                    >
                      <input
                        type="text"
                        value={draftMessage}
                        onChange={(e) => setDraftMessage(e.target.value)}
                        placeholder="Mesajını yaz..."
                        className="flex-1 rounded-2xl border border-white/10 bg-[#090607] px-4 py-2.5 text-xs text-white placeholder:text-[#786A66] outline-none focus:border-[#E51926]"
                      />
                      <button
                        type="submit"
                        className="w-10 h-10 rounded-2xl bg-linear-to-r from-[#D91424] to-[#FF6B2B] flex items-center justify-center text-white shadow-md active:scale-95 transition"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </form>
                  </div>
                ) : (
                  <div className="flex-1 p-5 space-y-4 overflow-y-auto">
                    <div className="flex items-center justify-between">
                      <h2 className="text-base font-bold">
                        Eşleşmeler ({matchedProfiles.length})
                      </h2>
                      <span className="text-[11px] text-[#FF7A59]">Kalıcı sohbetler</span>
                    </div>

                    {matchedProfiles.length === 0 ? (
                      <div className="rounded-3xl border border-white/8 bg-white/2 p-6 text-center space-y-2">
                        <Heart className="w-6 h-6 text-[#E51926] mx-auto" />
                        <p className="text-xs text-[#A39693]">
                          Keşfet&apos;te sağa kaydırdığın ve eşleştiğin kişiler anında burada görünür.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {matchedProfiles.map((person) => {
                          const key = person.matchId || person.id;
                          const msgs = messagesByChat[key] || [];
                          const lastText =
                            msgs[msgs.length - 1]?.text ||
                            person.lastMessageText ||
                            `${person.department} • İlk mesajı at`;
                          return (
                            <button
                              key={person.id}
                              onClick={() => {
                                setActiveChatUser(person);
                                setChatInfoOpen(false);
                              }}
                              className="w-full rounded-2xl border border-white/8 bg-white/3 p-3 flex items-center gap-3 text-left hover:border-[#E51926]/45 hover:bg-white/5 transition"
                            >
                              <div className="relative w-12 h-12 rounded-full overflow-hidden border border-[#E51926]/65 bg-[#241619] shrink-0">
                                {!failedImages[`list-${person.id}`] ? (
                                  <img
                                    src={person.slides[0].image}
                                    alt={person.name}
                                    onError={() =>
                                      setFailedImages((prev) => ({
                                        ...prev,
                                        [`list-${person.id}`]: true,
                                      }))
                                    }
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-sm font-bold text-[#FF8C73]">
                                    {person.name[0]}
                                  </div>
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between">
                                  <span className="text-sm font-semibold">{person.name}</span>
                                  <span className="text-[11px] font-bold text-[#FF7A59]">
                                    %{person.matchScore}
                                  </span>
                                </div>
                                <p className="text-xs text-[#9E8F8B] truncate mt-0.5">{lastText}</p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* SEKME 4: PROFİL & TERCİHLER */}
            {tab === "profile" && (
              <div className="flex-1 p-5 space-y-5 overflow-y-auto">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3.5">
                    {currentUser?.photos?.[0] ? (
                      <img
                        src={currentUser.photos[0]}
                        alt="Profil"
                        className="w-14 h-14 rounded-2xl object-cover border border-[#E51926]/40 shadow-lg"
                      />
                    ) : (
                      <KampoLogo size={54} />
                    )}
                    <div>
                      <h2 className="text-lg font-bold flex items-center gap-1.5">
                        <span>
                          {currentUser?.name
                            ? `${currentUser.name}, ${currentUser.age || 20}`
                            : "Kampüs Profilin"}
                        </span>
                        {currentUser?.role === "ADMIN" && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-[#E51926]/20 border border-[#E51926]/40 px-2 py-0.5 text-[10px] font-bold text-[#FF8C7A]">
                            <KampoShieldIcon className="w-3 h-3" /> ADMIN
                          </span>
                        )}
                      </h2>
                      <p className="text-xs text-[#FF7A59] font-medium">
                        {currentUser?.department || `${universityCode} • .edu.tr Onaylı`}
                      </p>
                      {currentUser?.email && (
                        <p className="text-[11px] text-[#8E807C]">{currentUser.email}</p>
                      )}
                      {currentUser?.bio && (
                        <p className="text-[11px] text-[#C2B5B0] mt-1 leading-snug">{currentUser.bio}</p>
                      )}
                    </div>
                  </div>

                  {savedToast && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 text-[10px] text-emerald-300">
                      <Check className="w-3 h-3" /> Kaydedildi
                    </span>
                  )}
                </div>

                <div className="rounded-2xl border border-white/8 bg-white/3 p-4 flex items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="text-sm font-semibold flex items-center gap-1.5">
                      <EyeOff className="w-4 h-4 text-[#FF5733]" />
                      Aynı Bölümü Gizle
                    </div>
                    <p className="text-[11px] text-[#9E8F8B]">
                      Kendi sınıfından kimse seni Keşfet&apos;te görmez.
                    </p>
                  </div>
                  <button
                    onClick={() => updateLiveProfileSetting({ hideSameDepartment: !hideSameDept })}
                    className={`h-6 w-11 rounded-full p-0.5 transition ${
                      hideSameDept
                        ? "bg-linear-to-r from-[#D91424] to-[#FF6B2B]"
                        : "bg-white/15"
                    }`}
                  >
                    <div
                      className={`h-5 w-5 rounded-full bg-white transition ${
                        hideSameDept ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#B8A9A4]">
                      İlgi Alanların ({activeInterestsList.length})
                    </h3>
                    <span className="text-[11px] text-[#FF7A59]">Veritabanına kaydedilir</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {ALL_INTERESTS.map((interest) => {
                      const active = activeInterestsList.includes(interest);
                      return (
                        <button
                          key={interest}
                          onClick={() => toggleInterest(interest)}
                          className={`rounded-2xl border px-2 py-3 text-[11px] font-medium text-center transition-all active:scale-95 ${
                            active
                              ? "border-[#E51926] bg-linear-to-b from-[#E51926]/24 to-[#FF6B2B]/10 text-white shadow-[0_6px_18px_rgba(229,25,38,0.2)]"
                              : "border-white/8 bg-white/2 text-[#9E8F8B] hover:text-white"
                          }`}
                        >
                          {interest}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {currentUser && (
                  <ProfileSettingsPanel
                    user={currentUser as unknown as KampoUser}
                    onUserUpdated={(u) => setCurrentUser(u as unknown as DbUser)}
                    onOpenTerms={() => setTermsOpen(true)}
                    onOpenAdmin={() => setAdminOpen(true)}
                    onAccountDeleted={() => {
                      setCurrentUser(null);
                      setStep("email");
                    }}
                  />
                )}

                <TermsModal open={termsOpen} onClose={() => setTermsOpen(false)} />
                <AdminPanelModal
                  open={adminOpen}
                  onClose={() => setAdminOpen(false)}
                  onNotesChanged={() => fetchNotes()}
                />

                                {currentUser && (
                  <ProfileSettingsPanel
                    user={currentUser as unknown as KampoUser}
                    onUserUpdated={(u) => setCurrentUser(u as unknown as DbUser)}
                    onOpenTerms={() => setTermsOpen(true)}
                    onOpenAdmin={() => setAdminOpen(true)}
                    onAccountDeleted={() => {
                      setCurrentUser(null);
                      setStep("email");
                    }}
                  />
                )}

                <TermsModal open={termsOpen} onClose={() => setTermsOpen(false)} />
                <AdminPanelModal
                  open={adminOpen}
                  onClose={() => setAdminOpen(false)}
                  onNotesChanged={() => fetchNotes()}
                />

                                {currentUser && (
                  <ProfileSettingsPanel
                    user={currentUser as unknown as KampoUser}
                    onUserUpdated={(u) => setCurrentUser(u as unknown as DbUser)}
                    onOpenTerms={() => setTermsOpen(true)}
                    onOpenAdmin={() => setAdminOpen(true)}
                    onAccountDeleted={() => {
                      setCurrentUser(null);
                      setStep("email");
                    }}
                  />
                )}

                <TermsModal open={termsOpen} onClose={() => setTermsOpen(false)} />
                <AdminPanelModal
                  open={adminOpen}
                  onClose={() => setAdminOpen(false)}
                  onNotesChanged={() => fetchNotes()}
                />

                                {currentUser && (
                  <button
                    onClick={handleLogout}
                    className="w-full rounded-2xl border border-white/10 bg-white/3 py-3 text-xs font-medium text-[#BEB1AC] hover:text-white hover:border-[#E51926]/40 flex items-center justify-center gap-2 transition"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Oturumu Kapat</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* ALT NAVİGASYON BARI */}
          <nav className="border-t border-white/7 bg-[#0B0809]/95 backdrop-blur-xl px-3 py-2 grid grid-cols-4 gap-1 z-20">
            {[
              { id: "discover", label: "Keşfet", icon: GlassesIcon },
              { id: "pulse", label: "Nabız", icon: Sparkles },
              { id: "chats", label: "Sohbet", icon: MessageCircle, badge: matchedProfiles.length },
              { id: "profile", label: "Profil", icon: User },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveChatUser(null);
                    setChatInfoOpen(false);
                    setTab(item.id as typeof tab);
                    if (item.id === "discover" && profiles.length === 0) fetchDiscover(intentFilter);
                    if (item.id === "pulse" && notes.length === 0) fetchNotes();
                    if (item.id === "chats" && currentUser) fetchMatches();
                  }}
                  className={`relative py-2 flex flex-col items-center justify-center gap-1 rounded-2xl text-[11px] font-medium transition ${
                    active ? "text-[#FF5A45] bg-[#E51926]/12" : "text-[#7A6D69] hover:text-white"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                  {item.badge ? (
                    <span className="absolute top-1.5 right-4 min-w-4 h-4 px-1 rounded-full bg-linear-to-r from-[#D91424] to-[#FF6B2B] text-[9px] font-bold text-white flex items-center justify-center">
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </section>
      )}
    </main>
  );
}
