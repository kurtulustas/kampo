"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Coins, LogIn, MessageCircle, Sparkles, User } from "lucide-react";
import type { ShopCategory } from "@/lib/shop";
import {
  formatClockTime,
  mapPublicUserToCampusProfile,
  type BlindMatchStatusResponse,
  type CampusNoteItem,
  type CampusProfile,
  type ChatMessage,
  type GrowthStatus,
  type IntentMode,
  type KampoUser,
  type LikesResponse,
  type NoteReactionKind,
  type PublicCampusUser,
} from "@/lib/types";
import { AuthScreen } from "./components/AuthScreen";
import { BlindMatchModal } from "./components/BlindMatchModal";
import { ChatsTab } from "./components/ChatsTab";
import { DiscoverTab } from "./components/DiscoverTab";
import { AdminPanelModal, TermsModal } from "./components/KampoExtras";
import { GlassesIcon, KampoLogo } from "./components/KampoLogo";
import { KampoShopModal } from "./components/KampoShopModal";
import { MatchCelebrationModal } from "./components/MatchCelebrationModal";
import { ProfileTab } from "./components/ProfileTab";
import { PulseTab } from "./components/PulseTab";
import { ReportModal, useToast } from "./components/ToastProvider";
import { useNow } from "./components/UserAvatarWithCosmetics";

export default function HomePage() {
  const toast = useToast();
  const nowMs = useNow(20000);
  const localSeqRef = useRef(0);

  const [authChecking, setAuthChecking] = useState(true);
  const [currentUser, setCurrentUser] = useState<KampoUser | null>(null);
  const [step, setStep] = useState<"email" | "otp" | "onboarding" | "app">("email");
  const [universityCode, setUniversityCode] = useState("ADU");

  const [tab, setTab] = useState<"discover" | "pulse" | "chats" | "profile">("discover");
  const [intentFilter, setIntentFilter] = useState<IntentMode | "ALL">("ALL");

  const [profiles, setProfiles] = useState<CampusProfile[]>([]);
  const [discoverDeckKey, setDiscoverDeckKey] = useState(0);
  const [loadingDiscover, setLoadingDiscover] = useState(false);

  const [notes, setNotes] = useState<CampusNoteItem[]>([]);
  const [loadingNotes, setLoadingNotes] = useState(false);

  const [matchedProfiles, setMatchedProfiles] = useState<CampusProfile[]>([]);
  const [loadingMatches, setLoadingMatches] = useState(false);

  const [likesData, setLikesData] = useState<LikesResponse>({
    count: 0,
    unlocked: false,
    items: [],
  });
  const [loadingLikes, setLoadingLikes] = useState(false);

  // Büyüme & Günlük Seri Durumu
  const [growth, setGrowth] = useState<GrowthStatus | null>(null);
  const [claimingDaily, setClaimingDaily] = useState(false);

  // 21.00 Kör Eşleşme Durumu
  const [blindStatus, setBlindStatus] = useState<BlindMatchStatusResponse | null>(null);
  const [joiningBlind, setJoiningBlind] = useState(false);
  const [blindModal, setBlindModal] = useState<{
    open: boolean;
    sessionId: string | null;
    previewMode: boolean;
  }>({ open: false, sessionId: null, previewMode: false });

  const [matchModalUser, setMatchModalUser] = useState<CampusProfile | null>(null);
  const [activeChatUser, setActiveChatUser] = useState<CampusProfile | null>(null);
  const [messagesByChat, setMessagesByChat] = useState<Record<string, ChatMessage[]>>({});

  const [shopState, setShopState] = useState<{
    open: boolean;
    tab: ShopCategory | "coins";
  }>({ open: false, tab: "crown" });
  const [termsOpen, setTermsOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState<{
    type: "NOTE" | "USER" | "MESSAGE";
    id: string;
    label?: string;
  } | null>(null);

  function nextLocalId(prefix: string): string {
    localSeqRef.current += 1;
    return `${prefix}-${localSeqRef.current}`;
  }

  const handleSessionExpired = useCallback(() => {
    setCurrentUser(null);
    setMatchedProfiles([]);
    setLikesData({ count: 0, unlocked: false, items: [] });
    setGrowth(null);
    setActiveChatUser(null);
    setStep("email");
    toast.error("Oturum süren doldu. Lütfen tekrar giriş yap.");
  }, [toast]);

  const fetchDiscover = useCallback(
    async (filterMode: IntentMode | "ALL" = "ALL", silent = false) => {
      if (!silent) setLoadingDiscover(true);
      try {
        const res = await fetch(`/api/discover?intent=${filterMode}`);
        const data = await res.json();
        if (res.ok && Array.isArray(data.candidates)) {
          const mapped = (data.candidates as PublicCampusUser[]).map((u) =>
            mapPublicUserToCampusProfile(u)
          );
          setProfiles(mapped);
          setDiscoverDeckKey((k) => k + 1);
        }
      } catch {
        if (!silent) toast.error("Keşfet profilleri yüklenemedi.");
      } finally {
        if (!silent) setLoadingDiscover(false);
      }
    },
    [toast]
  );

  const fetchNotes = useCallback(
    async (silent = false) => {
      if (!silent) setLoadingNotes(true);
      try {
        const res = await fetch("/api/notes");
        const data = await res.json();
        if (res.ok && Array.isArray(data.notes)) {
          setNotes(data.notes);
        }
      } catch {
        if (!silent) toast.error("Kampüs notları alınamadı.");
      } finally {
        if (!silent) setLoadingNotes(false);
      }
    },
    [toast]
  );

  const fetchMatches = useCallback(
    async (silent = false) => {
      if (!silent) setLoadingMatches(true);
      try {
        const res = await fetch("/api/matches");
        if (res.status === 401) {
          handleSessionExpired();
          return;
        }
        const data = await res.json();
        if (res.ok && Array.isArray(data.matches)) {
          const mapped: CampusProfile[] = data.matches.map(
            (m: {
              matchId: string;
              unreadCount?: number;
              lastMessage?: {
                content: string;
                senderId: string;
                createdAt: string;
              } | null;
              otherUser: PublicCampusUser;
            }) =>
              mapPublicUserToCampusProfile(m.otherUser, {
                matchId: m.matchId,
                unreadCount: m.unreadCount ?? 0,
                lastMessageText: m.lastMessage?.content,
                lastMessageSenderId: m.lastMessage?.senderId,
                lastMessageAt: m.lastMessage?.createdAt,
              })
          );
          setMatchedProfiles(mapped);
        }
      } catch {
        // Sessiz
      } finally {
        if (!silent) setLoadingMatches(false);
      }
    },
    [handleSessionExpired]
  );

  const fetchLikes = useCallback(
    async (silent = false) => {
      if (!silent) setLoadingLikes(true);
      try {
        const res = await fetch("/api/likes");
        if (res.status === 401) {
          handleSessionExpired();
          return;
        }
        const data = await res.json();
        if (res.ok && typeof data.count === "number") {
          setLikesData(data as LikesResponse);
        }
      } catch {
        // Sessiz
      } finally {
        if (!silent) setLoadingLikes(false);
      }
    },
    [handleSessionExpired]
  );

  const fetchGrowth = useCallback(async () => {
    try {
      const res = await fetch("/api/growth");
      const data = await res.json();
      if (res.ok && data.growth) {
        setGrowth(data.growth as GrowthStatus);
      }
    } catch {
      // Sessiz
    }
  }, []);

  const fetchBlindStatus = useCallback(async (autoOpenIfPaired = false) => {
    try {
      const res = await fetch("/api/blind-match");
      const data = await res.json();
      if (res.ok && typeof data.isWindowOpen === "boolean") {
        const statusObj = data as BlindMatchStatusResponse;
        setBlindStatus(statusObj);
        if (autoOpenIfPaired && statusObj.activeSessionId) {
          setBlindModal({
            open: true,
            sessionId: statusObj.activeSessionId,
            previewMode: false,
          });
        }
      }
    } catch {
      // Sessiz
    }
  }, []);

  const refreshCurrentUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me");
      const data = await res.json();
      if (data?.user) {
        setCurrentUser(data.user as KampoUser);
      }
    } catch {
      // Sessiz
    }
  }, []);

  const fetchMessagesForMatch = useCallback(
    async (matchId: string, myUserId: string) => {
      try {
        const res = await fetch(`/api/messages?matchId=${encodeURIComponent(matchId)}`);
        if (res.status === 401) {
          handleSessionExpired();
          return;
        }
        const data = await res.json();
        if (res.ok && Array.isArray(data.messages)) {
          const serverMsgs: ChatMessage[] = data.messages.map(
            (msg: { id: string; senderId: string; content: string; createdAt: string }) => ({
              id: msg.id,
              sender: msg.senderId === myUserId ? "me" : "them",
              text: msg.content,
              time: formatClockTime(msg.createdAt),
            })
          );
          setMessagesByChat((prev) => {
            const pendingLocal = (prev[matchId] || []).filter((m) => m.pending);
            return { ...prev, [matchId]: [...serverMsgs, ...pendingLocal] };
          });
          setMatchedProfiles((prev) =>
            prev.map((p) => (p.matchId === matchId ? { ...p, unreadCount: 0 } : p))
          );
        }
      } catch {
        // Sessiz
      }
    },
    [handleSessionExpired]
  );

  // Davet (?ref=...) parametresini yakala + ilk oturumu başlat
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const ref = params.get("ref")?.trim();
      if (ref && ref.length >= 6) {
        window.localStorage.setItem("kampo_ref", ref);
        const cleanUrl = window.location.pathname;
        window.history.replaceState({}, "", cleanUrl);
      }
    } catch {
      // Yoksay
    }

    async function bootstrapSession() {
      try {
        const res = await fetch("/api/auth/me");
        const data = await res.json();
        if (data?.banned) {
          toast.error("Bu hesap topluluk kuralları gereği askıya alınmıştır.");
        } else if (data?.user) {
          const u: KampoUser = data.user;
          setCurrentUser(u);
          setUniversityCode(u.university);
          if (u.isOnboarded) {
            setStep("app");
            fetchDiscover("ALL");
            fetchNotes();
            fetchMatches();
            fetchLikes();
            fetchGrowth();
            fetchBlindStatus(false);
          } else {
            setStep("onboarding");
          }
        }
      } catch {
        // Sessiz başlangıç
      } finally {
        setTimeout(() => setAuthChecking(false), 550);
      }
    }
    bootstrapSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Aktif Sohbet Mesaj Yoklaması (4 sn)
  useEffect(() => {
    if (step !== "app" || tab !== "chats" || !activeChatUser?.matchId || !currentUser?.id) {
      return;
    }
    const matchId = activeChatUser.matchId;
    const myId = currentUser.id;

    const initialTimer = setTimeout(() => {
      fetchMessagesForMatch(matchId, myId);
    }, 0);

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchMessagesForMatch(matchId, myId);
      }
    }, 4000);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [step, tab, activeChatUser?.matchId, currentUser?.id, fetchMessagesForMatch]);

  // Kör Eşleşme Kuyruğundayken Hızlı Eşleşme Yoklaması (3.5 sn)
  useEffect(() => {
    if (step !== "app" || !blindStatus?.inQueue) return;

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchBlindStatus(true);
      }
    }, 3500);

    return () => clearInterval(interval);
  }, [step, blindStatus?.inQueue, fetchBlindStatus]);

  // Genel Arka Plan Canlı Senkronizasyonu (Okunmamış Mesaj Rozeti & Nabız — 12 sn)
  useEffect(() => {
    if (step !== "app") return;

    const interval = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      if (currentUser && !activeChatUser) {
        fetchMatches(true);
        fetchLikes(true);
      }
      if (tab === "pulse") {
        fetchNotes(true);
        fetchBlindStatus(false);
      }
    }, 12000);

    return () => clearInterval(interval);
  }, [
    step,
    tab,
    currentUser,
    activeChatUser,
    fetchNotes,
    fetchMatches,
    fetchLikes,
    fetchBlindStatus,
  ]);

  // Günlük Kampüs Ödülü Talebi
  async function handleClaimDailyReward() {
    if (!currentUser || claimingDaily) return;
    setClaimingDaily(true);
    try {
      const res = await fetch("/api/growth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "claim_daily" }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.info(data.error || "Günlük ödül şu an alınamıyor.");
        return;
      }
      if (typeof data.coins === "number") {
        setCurrentUser((prev) => (prev ? { ...prev, coins: data.coins } : prev));
      }
      setGrowth((prev) =>
        prev
          ? {
              ...prev,
              streak: data.streak,
              canClaimDaily: false,
              nextClaimAt: data.nextClaimAt,
            }
          : prev
      );
      toast.success(
        `Gün ${data.streak} serisi tamamlandı! +${data.rewardCoins} Kampo Coin kazandın.`
      );
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setClaimingDaily(false);
    }
  }

  // Viral Kampüs Davet Bağlantısı Kopyala & Paylaş
  function getInviteUrl(): string {
    const base =
      typeof window !== "undefined" ? window.location.origin : "https://kampo.live";
    const code = growth?.inviteCode || currentUser?.id || "";
    return code ? `${base}/?ref=${encodeURIComponent(code)}` : base;
  }

  async function handleCopyInviteLink() {
    const url = getInviteUrl();
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Davet bağlantın kopyalandı! Kayıt olan her arkadaşınla +50 Coin kazan.");
    } catch {
      toast.info(url);
    }
  }

  async function handleShareInviteLink() {
    const url = getInviteUrl();
    const shareText = `Kampo'da sadece .edu.tr onaylı kampüs öğrencileri var! Bağlantımla katıl, ikimiz de +50 Kampo Coin kazanalım:`;
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: "Kampo — Kampüs Özel Ağı",
          text: shareText,
          url,
        });
        return;
      } catch {
        // Kullanıcı paylaşım penceresini kapattıysa sessiz geç
        return;
      }
    }
    await handleCopyInviteLink();
  }

  // 21.00 Kör Eşleşme Kuyruk İşlemleri
  async function handleJoinBlindQueue() {
    if (!currentUser || joiningBlind) return;
    setJoiningBlind(true);
    try {
      const res = await fetch("/api/blind-match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "join" }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.info(data.error || "Kör Eşleşme havuzuna şu an katılınamıyor.");
        return;
      }
      if (data.paired && data.sessionId) {
        toast.success("Frekans yakalandı! Gizemli bir kampüs öğrencisiyle eşleştin.");
        setBlindModal({ open: true, sessionId: data.sessionId, previewMode: false });
      } else {
        toast.info("Kör Eşleşme sırasına girdin. Eşleşme bulunduğunda sohbet otomatik açılır.");
      }
      await fetchBlindStatus(false);
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setJoiningBlind(false);
    }
  }

  async function handleLeaveBlindQueue() {
    if (!currentUser || joiningBlind) return;
    setJoiningBlind(true);
    try {
      await fetch("/api/blind-match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "leave" }),
      });
      toast.info("Kör Eşleşme sırasından ayrıldın.");
      await fetchBlindStatus(false);
    } finally {
      setJoiningBlind(false);
    }
  }

  // Pulse Not Tepkileri (Optimistic 1-Tap)
  async function handleReactNote(noteId: string, kind: NoteReactionKind) {
    if (!currentUser) return;

    setNotes((prev) =>
      prev.map((n) => {
        if (n.id !== noteId) return n;
        const currCounts = n.reactionCounts || { SPARK: 0, JOIN: 0, COFFEE: 0 };
        const currMine = n.myReactions || [];
        const hasIt = currMine.includes(kind);
        return {
          ...n,
          reactionCounts: {
            ...currCounts,
            [kind]: Math.max(0, currCounts[kind] + (hasIt ? -1 : 1)),
          },
          myReactions: hasIt
            ? currMine.filter((k) => k !== kind)
            : [...currMine, kind],
        };
      })
    );

    try {
      const res = await fetch("/api/notes/react", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ noteId, kind }),
      });
      const data = await res.json();
      if (res.ok && data.reactionCounts) {
        setNotes((prev) =>
          prev.map((n) =>
            n.id === noteId
              ? {
                  ...n,
                  reactionCounts: data.reactionCounts,
                  myReactions: data.myReactions,
                }
              : n
          )
        );
      }
    } catch {
      // Sessiz
    }
  }

  async function handleSwipe(
    actedProfile: CampusProfile,
    direction: "LEFT" | "RIGHT" | "SUPER"
  ) {
    if (!currentUser) return;
    try {
      const res = await fetch("/api/swipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toUserId: actedProfile.id, direction }),
      });
      if (res.status === 401) {
        handleSessionExpired();
        return;
      }
      const data = await res.json();
      if (res.ok && direction !== "LEFT" && data?.matched) {
        const matchedProfile: CampusProfile = data.matchedUser
          ? mapPublicUserToCampusProfile(data.matchedUser as PublicCampusUser, {
              matchId: typeof data.matchId === "string" ? data.matchId : undefined,
            })
          : {
              ...actedProfile,
              matchId: typeof data.matchId === "string" ? data.matchId : undefined,
            };

        setMatchedProfiles((prev) =>
          prev.some((p) => p.id === matchedProfile.id)
            ? prev
            : [matchedProfile, ...prev]
        );
        setLikesData((prev) => ({
          ...prev,
          count: Math.max(
            0,
            prev.items.filter((i) => !i.locked && i.user.id !== matchedProfile.id).length
          ),
          items: prev.items.filter((i) => i.locked || i.user.id !== matchedProfile.id),
        }));
        setMatchModalUser(matchedProfile);
      }
    } catch {
      toast.error("Kaydırma kaydedilirken bağlantı hatası oluştu.");
    }
  }

  async function handleRewindSwipe(rewoundProfile: CampusProfile) {
    if (!currentUser) return;
    fetch(`/api/swipe?toUserId=${encodeURIComponent(rewoundProfile.id)}`, {
      method: "DELETE",
    }).catch(() => null);
  }

  async function handleAcceptLike(admirer: PublicCampusUser) {
    if (!currentUser) return;
    const prevLikes = likesData;
    setLikesData((curr) => {
      const nextItems = curr.items.filter((i) => i.locked || i.user.id !== admirer.id);
      return { ...curr, count: nextItems.length, items: nextItems };
    });

    try {
      const res = await fetch("/api/swipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toUserId: admirer.id, direction: "RIGHT" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLikesData(prevLikes);
        toast.error(data.error || "Eşleşme tamamlanamadı.");
        return;
      }

      const matchedProfile = mapPublicUserToCampusProfile(
        (data.matchedUser as PublicCampusUser) || admirer,
        { matchId: typeof data.matchId === "string" ? data.matchId : undefined }
      );
      setMatchedProfiles((prev) =>
        prev.some((p) => p.id === matchedProfile.id) ? prev : [matchedProfile, ...prev]
      );
      setMatchModalUser(matchedProfile);
    } catch {
      setLikesData(prevLikes);
      toast.error("Bağlantı hatası.");
    }
  }

  async function handleCreateNote(payload: {
    spot: string;
    content: string;
    isGolden: boolean;
  }): Promise<boolean> {
    if (!currentUser) return false;

    const tempId = nextLocalId("temp-note");
    const optimisticNote: CampusNoteItem = {
      id: tempId,
      userId: currentUser.id,
      university: currentUser.university,
      spot: payload.spot,
      content: payload.content,
      isGolden: payload.isGolden,
      createdAt: new Date().toISOString(),
      reactionCounts: { SPARK: 0, JOIN: 0, COFFEE: 0 },
      myReactions: [],
      isAuthorActive: true,
      user: {
        id: currentUser.id,
        name: currentUser.name,
        department: currentUser.department,
        role: currentUser.role,
        photos: currentUser.photos,
        isPremium: currentUser.isPremium,
        activeCrown: currentUser.activeCrown,
        activeFrame: currentUser.activeFrame,
        activeBadge: currentUser.activeBadge,
        boostedUntil: currentUser.boostedUntil,
      },
    };

    setNotes((prev) => {
      if (payload.isGolden) {
        return [optimisticNote, ...prev];
      }
      const goldenNotes = prev.filter((n) => n.isGolden);
      const regularNotes = prev.filter((n) => !n.isGolden);
      return [...goldenNotes, optimisticNote, ...regularNotes];
    });

    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        setNotes((prev) => prev.filter((n) => n.id !== tempId));
        handleSessionExpired();
        return false;
      }
      const data = await res.json();
      if (!res.ok || !data.note) {
        setNotes((prev) => prev.filter((n) => n.id !== tempId));
        toast.error(data.error || "Not paylaşılamadı.");
        if (data.needCoins) {
          setShopState({ open: true, tab: "coins" });
        }
        return false;
      }

      setNotes((prev) =>
        prev.map((n) => (n.id === tempId ? (data.note as CampusNoteItem) : n))
      );
      if (typeof data.coins === "number") {
        setCurrentUser((prev) => (prev ? { ...prev, coins: data.coins } : prev));
      }
      toast.success(
        payload.isGolden ? "Altın Notun kampüs duvarına sabitlendi." : "Notun paylaşıldı."
      );
      return true;
    } catch {
      setNotes((prev) => prev.filter((n) => n.id !== tempId));
      toast.error("Not paylaşılırken bağlantı hatası oluştu.");
      return false;
    }
  }

  async function handleDeleteNote(noteId: string) {
    const previousNotes = notes;
    setNotes((prev) => prev.filter((n) => n.id !== noteId));

    try {
      const res = await fetch(`/api/notes?id=${encodeURIComponent(noteId)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setNotes(previousNotes);
        const data = await res.json().catch(() => ({}));
        toast.error(data.error || "Not silinemedi.");
        return;
      }
      toast.info("Not kaldırıldı.");
    } catch {
      setNotes(previousNotes);
      toast.error("Bağlantı hatası.");
    }
  }

  async function handleSendMessage(targetUser: CampusProfile, rawText: string) {
    const trimmed = rawText.trim();
    if (!trimmed) return;
    if (!currentUser || !targetUser.matchId) {
      toast.info("Mesaj göndermek için öğrenci hesabınla giriş yapmalısın.");
      return;
    }

    const matchId = targetUser.matchId;
    const tempId = nextLocalId("msg");
    const optimisticMsg: ChatMessage = {
      id: tempId,
      sender: "me",
      text: trimmed,
      time: "Şimdi",
      pending: true,
    };

    setMessagesByChat((prev) => ({
      ...prev,
      [matchId]: [...(prev[matchId] || []), optimisticMsg],
    }));

    setMatchedProfiles((prev) => {
      const updated = prev.map((p) =>
        p.id === targetUser.id
          ? {
              ...p,
              lastMessageText: trimmed,
              lastMessageSenderId: currentUser.id,
              unreadCount: 0,
            }
          : p
      );
      const activeItem = updated.find((p) => p.id === targetUser.id);
      const others = updated.filter((p) => p.id !== targetUser.id);
      return activeItem ? [activeItem, ...others] : updated;
    });

    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ matchId, content: trimmed }),
      });
      if (res.status === 401) {
        handleSessionExpired();
        return;
      }
      const data = await res.json();
      if (!res.ok || !data.message) {
        setMessagesByChat((prev) => ({
          ...prev,
          [matchId]: (prev[matchId] || []).filter((m) => m.id !== tempId),
        }));
        toast.error(data.error || "Mesaj gönderilemedi.");
        return;
      }

      const savedMsg: ChatMessage = {
        id: data.message.id,
        sender: "me",
        text: data.message.content,
        time: formatClockTime(data.message.createdAt),
        pending: false,
      };

      setMessagesByChat((prev) => ({
        ...prev,
        [matchId]: (prev[matchId] || []).map((m) => (m.id === tempId ? savedMsg : m)),
      }));
    } catch {
      setMessagesByChat((prev) => ({
        ...prev,
        [matchId]: (prev[matchId] || []).filter((m) => m.id !== tempId),
      }));
      toast.error("Mesaj gönderilirken bağlantı hatası oluştu.");
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    setCurrentUser(null);
    setMatchedProfiles([]);
    setLikesData({ count: 0, unlocked: false, items: [] });
    setGrowth(null);
    setMessagesByChat({});
    setActiveChatUser(null);
    setTab("discover");
    setStep("email");
    toast.info("Oturumun güvenli şekilde kapatıldı.");
  }

  function handleRequireLogin() {
    toast.info("Bu özelliği kullanmak için .edu.tr e-postanla giriş yapmalısın.");
    setStep("email");
  }

  function openShop(initialTab: ShopCategory | "coins" = "crown") {
    if (!currentUser) {
      handleRequireLogin();
      return;
    }
    setShopState({ open: true, tab: initialTab });
  }

  if (authChecking) {
    return (
      <main className="relative min-h-dvh bg-[#07070A] text-[#FAFAFA] flex flex-col items-center justify-center gap-3 overflow-hidden">
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-64 rounded-full bg-[#CCFF00]/10 blur-3xl" />
        <KampoLogo size={56} />
        <h1 className="text-xl font-black tracking-[-0.04em] mt-1">KAMPO</h1>
        <p className="font-mono text-[10px] tracking-[0.24em] uppercase text-[#A1A1AA]">
          KAMPÜS FREKANSI YÜKLENİYOR
        </p>
        <div className="absolute bottom-8 font-mono text-[10px] tracking-[0.2em] uppercase text-[#52525B]">
          DEVELOPED BY <span className="text-[#CCFF00] font-bold">KURTULUSTAS</span>
        </div>
      </main>
    );
  }

  const totalUnreadMessages = matchedProfiles.reduce(
    (sum, p) => sum + (p.unreadCount || 0),
    0
  );
  const urgentChatAlerts = totalUnreadMessages + likesData.count;

  return (
    <main className="relative min-h-dvh bg-[#07070A] text-[#FAFAFA] flex items-center justify-center sm:p-5 overflow-hidden">
      {/* Midnight Studio Katmanlı Atmosferik Işıklandırma */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
        style={{
          background:
            "radial-gradient(ellipse 65% 50% at 50% 0%, rgba(56,189,248,0.10) 0%, transparent 70%), radial-gradient(ellipse 55% 45% at 20% 85%, rgba(139,92,246,0.08) 0%, transparent 70%), radial-gradient(ellipse 50% 40% at 82% 80%, rgba(204,255,0,0.06) 0%, transparent 70%)",
        }}
      >
        <div className="hidden sm:block absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-144 h-196 rounded-full bg-linear-to-tr from-[#38BDF8]/[0.07] via-[#818CF8]/[0.05] to-[#CCFF00]/[0.06] blur-3xl" />
      </div>

      {step !== "app" && (
        <AuthScreen
          step={step}
          setStep={setStep}
          currentUser={currentUser}
          universityCode={universityCode}
          setUniversityCode={setUniversityCode}
          onOpenTerms={() => setTermsOpen(true)}
          onGuestBrowse={() => {
            setStep("app");
            fetchDiscover("ALL");
            fetchNotes();
            fetchBlindStatus(false);
          }}
          onAuthenticated={(u) => {
            setCurrentUser(u);
            setUniversityCode(u.university);
            if (u.isOnboarded) {
              setStep("app");
              fetchDiscover("ALL");
              fetchNotes();
              fetchMatches();
              fetchLikes();
              fetchGrowth();
              fetchBlindStatus(false);
            } else {
              setStep("onboarding");
            }
          }}
        />
      )}

      {step === "app" && (
        <section className="relative z-10 w-full sm:max-w-108 h-dvh sm:h-212 sm:max-h-[93dvh] sm:rounded-[34px] sm:border border-white/12 bg-[#0B0B0F] flex flex-col justify-between overflow-hidden shadow-[0_32px_120px_rgba(0,0,0,0.88),0_0_80px_rgba(56,189,248,0.06),inset_0_1px_0_rgba(255,255,255,0.08)]">
          <MatchCelebrationModal
            currentUser={currentUser}
            matchedUser={matchModalUser}
            nowMs={nowMs}
            onClose={() => setMatchModalUser(null)}
            onOpenChat={(target) => {
              setMatchModalUser(null);
              setActiveChatUser(target);
              setTab("chats");
            }}
            onSendQuickOpener={(target, opener) => {
              setMatchModalUser(null);
              setActiveChatUser(target);
              setTab("chats");
              handleSendMessage(target, opener);
            }}
          />

          {/* ÜST EDİTORYAL HEADER */}
          <header className="px-4 pt-3.5 pb-2.5 flex items-center justify-between border-b border-white/[0.07] bg-[#0D0D12]/90 backdrop-blur-xl z-20 shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveChatUser(null);
                setTab("discover");
              }}
              className="flex items-center gap-2.5"
            >
              <KampoLogo size={32} />
              <span className="font-black text-base tracking-[-0.04em] leading-none">
                KAMPO
              </span>
            </button>

            <div className="flex items-center gap-2">
              {currentUser ? (
                <button
                  type="button"
                  onClick={() => openShop("crown")}
                  title="Kozmetik Atölyesi & VIP"
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/14 px-2.5 py-1 font-mono text-[11px] font-bold text-zinc-100 transition tabular-nums"
                >
                  <Coins className="w-3 h-3 text-[#CCFF00]" />
                  <span>{currentUser.role === "ADMIN" ? "∞" : currentUser.coins}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setStep("email")}
                  className="inline-flex items-center gap-1 rounded-full bg-[#CCFF00] px-2.5 py-1 font-mono text-[10px] font-black text-[#09090B] hover:brightness-105 transition"
                >
                  <LogIn className="w-3 h-3" />
                  <span>GİRİŞ</span>
                </button>
              )}

              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.04] border border-white/10 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-200">
                <span className="w-1.5 h-1.5 rounded-full bg-[#CCFF00] animate-pulse" />
                {universityCode} {"//"} CANLI
              </span>
            </div>
          </header>

          {/* SEKME İÇERİĞİ */}
          <div className="flex-1 relative flex flex-col overflow-hidden">
            {tab === "discover" && (
              <DiscoverTab
                key={discoverDeckKey}
                currentUser={currentUser}
                profiles={profiles}
                loading={loadingDiscover}
                intentFilter={intentFilter}
                likesCount={likesData.count}
                nowMs={nowMs}
                onFilterChange={(mode) => {
                  setIntentFilter(mode);
                  fetchDiscover(mode);
                }}
                onRefresh={() => fetchDiscover(intentFilter)}
                onSwipe={handleSwipe}
                onRewindSwipe={handleRewindSwipe}
                onOpenLikes={() => {
                  setActiveChatUser(null);
                  setTab("chats");
                }}
                onOpenShop={() => openShop("boost")}
                onShareInvite={handleShareInviteLink}
                onReportUser={(p) =>
                  setReportTarget({
                    type: "USER",
                    id: p.id,
                    label: `${p.name} (${p.department})`,
                  })
                }
                onRequireLogin={handleRequireLogin}
              />
            )}

            {tab === "pulse" && (
              <PulseTab
                currentUser={currentUser}
                universityCode={universityCode}
                notes={notes}
                loading={loadingNotes}
                nowMs={nowMs}
                blindStatus={blindStatus}
                joiningBlind={joiningBlind}
                growth={growth}
                claimingDaily={claimingDaily}
                onJoinBlindQueue={handleJoinBlindQueue}
                onLeaveBlindQueue={handleLeaveBlindQueue}
                onOpenBlindSession={(sid) =>
                  setBlindModal({ open: true, sessionId: sid, previewMode: false })
                }
                onOpenAdminBlindPreview={() =>
                  setBlindModal({ open: true, sessionId: null, previewMode: true })
                }
                onClaimDailyReward={handleClaimDailyReward}
                onCreateNote={handleCreateNote}
                onReactNote={handleReactNote}
                onDeleteNote={handleDeleteNote}
                onReportNote={(n) =>
                  setReportTarget({
                    type: "NOTE",
                    id: n.id,
                    label: `${n.spot}: "${n.content.slice(0, 40)}..."`,
                  })
                }
                onOpenShop={() => openShop("coins")}
                onRequireLogin={handleRequireLogin}
              />
            )}

            {tab === "chats" && (
              <ChatsTab
                currentUser={currentUser}
                matchedProfiles={matchedProfiles}
                loadingMatches={loadingMatches}
                likesData={likesData}
                loadingLikes={loadingLikes}
                activeChatUser={activeChatUser}
                messagesByChat={messagesByChat}
                nowMs={nowMs}
                onSelectChat={(p) => {
                  setActiveChatUser(p);
                  if (p) {
                    setMatchedProfiles((prev) =>
                      prev.map((item) =>
                        item.id === p.id ? { ...item, unreadCount: 0 } : item
                      )
                    );
                  }
                }}
                onSendMessage={handleSendMessage}
                onAcceptLike={handleAcceptLike}
                onOpenShop={(t) => openShop(t || "coins")}
                onGoDiscover={() => setTab("discover")}
                onReportUser={(p) =>
                  setReportTarget({
                    type: "USER",
                    id: p.id,
                    label: `${p.name} (${p.department})`,
                  })
                }
                onRequireLogin={handleRequireLogin}
              />
            )}

            {tab === "profile" && (
              <ProfileTab
                key={currentUser?.id || "guest"}
                user={currentUser}
                universityCode={universityCode}
                nowMs={nowMs}
                growth={growth}
                claimingDaily={claimingDaily}
                onClaimDailyReward={handleClaimDailyReward}
                onCopyInviteLink={handleCopyInviteLink}
                onShareInviteLink={handleShareInviteLink}
                onUserUpdated={(updated) => setCurrentUser(updated)}
                onOpenShop={(t) => openShop(t || "crown")}
                onOpenTerms={() => setTermsOpen(true)}
                onOpenAdmin={() => setAdminOpen(true)}
                onLogout={handleLogout}
                onAccountDeleted={() => {
                  setCurrentUser(null);
                  setMatchedProfiles([]);
                  setLikesData({ count: 0, unlocked: false, items: [] });
                  setGrowth(null);
                  setStep("email");
                }}
                onRequireLogin={handleRequireLogin}
                onPrivacyChanged={() => fetchDiscover(intentFilter, true)}
              />
            )}
          </div>

          {/* YÜZEN / CAM ALT NAVİGASYON BARI (iOS Klavye Açıkken Otomatik Gizlenmez / Güvenli Alan) */}
          {!activeChatUser && (
            <div className="px-3.5 pt-1.5 pb-safe bg-linear-to-t from-[#0B0B0F] via-[#0B0B0F]/95 to-transparent z-20 shrink-0">
              <nav className="rounded-3xl border border-white/10 bg-[#121218]/92 backdrop-blur-2xl p-1.5 grid grid-cols-4 gap-1 shadow-[0_14px_38px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.06)]">
                {[
                  {
                    id: "discover" as const,
                    label: "Keşfet",
                    icon: GlassesIcon,
                    badge: 0,
                    urgent: false,
                  },
                  {
                    id: "pulse" as const,
                    label: "Nabız",
                    icon: Sparkles,
                    badge: blindStatus?.activeSessionId ? 1 : 0,
                    urgent: Boolean(blindStatus?.activeSessionId),
                  },
                  {
                    id: "chats" as const,
                    label: "Sohbet",
                    icon: MessageCircle,
                    badge:
                      urgentChatAlerts > 0
                        ? urgentChatAlerts
                        : matchedProfiles.length,
                    urgent: urgentChatAlerts > 0,
                  },
                  {
                    id: "profile" as const,
                    label: "Profil",
                    icon: User,
                    badge: growth?.canClaimDaily ? 1 : 0,
                    urgent: Boolean(growth?.canClaimDaily),
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveChatUser(null);
                        setTab(item.id);
                        if (item.id === "discover" && profiles.length === 0) {
                          fetchDiscover(intentFilter);
                        }
                        if (item.id === "pulse") {
                          if (notes.length === 0) fetchNotes();
                          fetchBlindStatus(false);
                        }
                        if (item.id === "chats" && currentUser) {
                          fetchMatches(matchedProfiles.length > 0);
                          fetchLikes(likesData.items.length > 0);
                        }
                        if (item.id === "profile" && currentUser) {
                          fetchGrowth();
                        }
                      }}
                      className={`relative min-h-[46px] py-2 flex flex-col items-center justify-center gap-0.5 rounded-2xl text-[10px] font-semibold transition-all ${
                        active
                          ? "bg-white/[0.09] text-white border border-white/12 shadow-sm"
                          : "text-zinc-500 hover:text-zinc-200"
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${active ? "text-[#CCFF00]" : ""}`} />
                      <span>{item.label}</span>
                      {active && (
                        <span className="w-3 h-[2px] rounded-full bg-[#CCFF00] mt-0.5" />
                      )}
                      {item.badge > 0 && (
                        <span
                          className={`absolute top-1 right-3.5 min-w-4 h-4 px-1 rounded-full font-mono text-[9px] font-black flex items-center justify-center tabular-nums ${
                            item.urgent
                              ? "bg-[#CCFF00] text-[#09090B] shadow-[0_0_8px_rgba(204,255,0,0.5)]"
                              : "bg-white/[0.14] text-zinc-200 border border-white/15"
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
          )}
        </section>
      )}

      {/* 21.00 KÖR EŞLEŞME MODALI (Canlı Oturum + Admin Güvenli Önizleme) */}
      <BlindMatchModal
        open={blindModal.open}
        sessionId={blindModal.sessionId}
        previewMode={blindModal.previewMode}
        currentUser={currentUser}
        nowMs={nowMs}
        onClose={() => {
          setBlindModal({ open: false, sessionId: null, previewMode: false });
          fetchBlindStatus(false);
        }}
        onRevealedMatch={(matchedProfile) => {
          setBlindModal({ open: false, sessionId: null, previewMode: false });
          setMatchedProfiles((prev) =>
            prev.some((p) => p.id === matchedProfile.id)
              ? prev
              : [matchedProfile, ...prev]
          );
          setActiveChatUser(matchedProfile);
          setTab("chats");
          fetchMatches(true);
        }}
      />

      <TermsModal open={termsOpen} onClose={() => setTermsOpen(false)} />

      {shopState.open && (
        <KampoShopModal
          key={shopState.tab}
          open={shopState.open}
          initialTab={shopState.tab}
          nowMs={nowMs}
          onClose={() => setShopState((prev) => ({ ...prev, open: false }))}
          user={currentUser}
          onUserUpdated={(updated) => {
            setCurrentUser(updated);
            fetchLikes(true);
          }}
        />
      )}

      <AdminPanelModal
        open={adminOpen}
        onClose={() => setAdminOpen(false)}
        onNotesChanged={() => fetchNotes(true)}
        onCurrentUserRefresh={refreshCurrentUser}
      />

      <ReportModal target={reportTarget} onClose={() => setReportTarget(null)} />
    </main>
  );
}
