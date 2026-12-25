export type IntentMode = "DATING" | "STUDY_COFFEE" | "EVENT_BUDDY";
export type NoteReactionKind = "SPARK" | "JOIN" | "COFFEE";

export interface CosmeticSubject {
  name?: string | null;
  photos?: string[];
  role?: string | null;
  isPremium?: boolean | null;
  activeCrown?: string | null;
  activeFrame?: string | null;
  activeBadge?: string | null;
  boostedUntil?: string | Date | null;
}

export interface KampoUser {
  id: string;
  email: string;
  university: string;
  faculty: string | null;
  department: string | null;
  name: string | null;
  age: number | null;
  bio: string | null;
  role: string;
  isBanned: boolean;
  isPremium: boolean;
  coins: number;
  activeCrown: string | null;
  activeFrame: string | null;
  activeBadge: string | null;
  ownedItems: string[];
  boostedUntil: string | null;
  intentMode: string;
  hideSameDepartment: boolean;
  interests: string[];
  photos: string[];
  promptQuestion: string | null;
  promptAnswer: string | null;
  isVerified?: boolean;
  isOnboarded: boolean;
  termsAcceptedAt: string | null;
  recoveryGmail: string | null;
  recoveryPhone: string | null;
  mfaEnabled: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface PublicCampusUser {
  id: string;
  name: string;
  age: number;
  university: string;
  faculty: string;
  department: string;
  bio: string;
  role: string;
  isPremium: boolean;
  activeCrown: string | null;
  activeFrame: string | null;
  activeBadge: string | null;
  boostedUntil: string | null;
  intentMode: IntentMode;
  interests: string[];
  photos: string[];
  promptQuestion: string;
  promptAnswer: string;
  matchScore: number;
  commonInterests: string[];
}

export interface ProfileSlide {
  image: string;
  caption: string;
  fallbackGradient: string;
  isPlaceholder?: boolean;
}

export interface CampusProfile extends PublicCampusUser {
  distance: string;
  intent: IntentMode;
  slides: ProfileSlide[];
  matchId?: string;
  lastMessageText?: string;
  lastMessageSenderId?: string;
  lastMessageAt?: string;
  unreadCount?: number;
}

export interface LikedByUnlockedItem {
  swipeId: string;
  isSuper: boolean;
  createdAt: string;
  locked: false;
  user: PublicCampusUser;
}

export interface LikedByLockedItem {
  swipeId: string;
  isSuper: boolean;
  createdAt: string;
  locked: true;
  teaser: {
    initial: string;
    faculty: string;
    intentMode: IntentMode;
    age: number;
    activeCrown: string | null;
    activeFrame: string | null;
  };
}

export type LikedByItem = LikedByUnlockedItem | LikedByLockedItem;

export interface LikesResponse {
  count: number;
  unlocked: boolean;
  items: LikedByItem[];
}

export interface CampusNoteAuthor {
  id: string;
  name: string | null;
  department: string | null;
  role: string;
  photos: string[];
  isPremium: boolean;
  activeCrown: string | null;
  activeFrame: string | null;
  activeBadge: string | null;
  boostedUntil?: string | null;
}

export interface NoteReactionCounts {
  SPARK: number;
  JOIN: number;
  COFFEE: number;
}

export interface CampusNoteItem {
  id: string;
  userId: string;
  university?: string;
  spot: string;
  content: string;
  isGolden: boolean;
  createdAt: string;
  user?: CampusNoteAuthor;
  reactionCounts?: NoteReactionCounts;
  myReactions?: NoteReactionKind[];
  isAuthorActive?: boolean;
}

export interface ChatMessage {
  id: string;
  sender: "me" | "them";
  text: string;
  time: string;
  pending?: boolean;
}

export interface GrowthStatus {
  streak: number;
  canClaimDaily: boolean;
  nextClaimAt: string | null;
  todayRewardCoins: number;
  rewardsSchedule: number[];
  inviteCode: string;
  referralCount: number;
  referralCoinsEarned: number;
}

export interface BlindMatchStatusResponse {
  serverTimeIso: string;
  istanbulClock: string;
  isWindowOpen: boolean;
  secondsRemaining: number;
  queueCount: number;
  inQueue: boolean;
  activeSessionId: string | null;
  isAdmin: boolean;
}

export interface BlindMessageItem {
  id: string;
  sender: "me" | "them";
  content: string;
  time: string;
}

export interface BlindSessionPayload {
  id: string;
  university: string;
  myAlias: string;
  partnerAlias: string;
  partnerHint: string;
  partnerCosmetics: {
    activeCrown: string | null;
    activeFrame: string | null;
  };
  icebreaker: string;
  status: "ACTIVE" | "REVEALED" | "ENDED";
  myRevealAccepted: boolean;
  partnerRevealAccepted: boolean;
  canReveal: boolean;
  messagesNeededForReveal: number;
  secondsNeededForReveal: number;
  totalMessages: number;
  elapsedSeconds: number;
  remainingSessionSeconds: number;
  matchId: string | null;
  partnerProfile: PublicCampusUser | null;
  messages: BlindMessageItem[];
}

export interface AdminUserItem {
  id: string;
  email: string;
  name: string | null;
  department: string | null;
  role: string;
  isBanned: boolean;
  isPremium: boolean;
  coins: number;
  photos: string[];
  activeCrown: string | null;
  activeFrame: string | null;
  activeBadge: string | null;
  recoveryGmail: string | null;
  recoveryPhone: string | null;
  createdAt: string;
}

export interface AdminNoteItem {
  id: string;
  spot: string;
  content: string;
  isGolden: boolean;
  createdAt: string;
  user: {
    name: string | null;
    email: string;
  };
}

export interface AdminReportItem {
  id: string;
  targetType: string;
  targetId: string;
  reason: string;
  status: string;
  createdAt: string;
  reporter: {
    name: string | null;
    email: string;
  };
}

export interface AdminDashboardData {
  stats: {
    userCount: number;
    noteCount: number;
    matchCount: number;
    openReportCount: number;
  };
  users: AdminUserItem[];
  notes: AdminNoteItem[];
  reports: AdminReportItem[];
}

export const ALL_INTERESTS = [
  "Gece Kahvesi",
  "Sinema",
  "Analog Fotoğraf",
  "Filtre Kahve",
  "Gece Kütüphanesi",
  "Konser",
  "Koşu",
  "İspanyolca",
  "Müzik",
  "Tiyatro",
  "Tenis",
  "Girişimcilik",
];

export const PROMPT_OPTIONS = [
  "Beni bir saniyede kazanan detay",
  "Finallerden sonra ilk yapacağım şey",
  "Kampüste favori köşem",
  "Hafta sonu ideal planım",
];

export const CAMPUS_SPOTS = [
  "Merkez Kütüphane",
  "Öğrenci Kafe",
  "Fakülte Bahçesi",
  "Spor Salonu",
  "Çim Alan",
  "Yemekhane Terası",
];

export const INTENT_META: Record<
  IntentMode,
  { label: string; short: string; code: string }
> = {
  DATING: { label: "Flört & Kıvılcım", short: "Flört", code: "01" },
  STUDY_COFFEE: { label: "Kahve & Kütüphane", short: "Kahve", code: "02" },
  EVENT_BUDDY: { label: "Etkinlik & Gece", short: "Etkinlik", code: "03" },
};

export const QUICK_OPENERS = [
  "Kampüste nasıl daha önce denk gelmedik?",
  "Kahve benden, masayı sen seç.",
  "Ortak noktalarımız fazla iyi duruyor.",
];

export const REPORT_REASON_PRESETS = [
  "Spam veya reklam içeriği",
  "Hakaret, zorbalık veya taciz",
  "Sahte profil veya başkasının fotoğrafı",
  "Kişisel veri / numara paylaşımı",
  "Topluluk kurallarına aykırı içerik",
];

export function isIntentMode(value: string | null | undefined): value is IntentMode {
  return value === "DATING" || value === "STUDY_COFFEE" || value === "EVENT_BUDDY";
}

const PLACEHOLDER_SVG =
  "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20600%20800%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%2318181B%22%2F%3E%3Cstop%20offset%3D%2255%25%22%20stop-color%3D%22%23111114%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2309090B%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Crect%20width%3D%22600%22%20height%3D%22800%22%20fill%3D%22url(%23g)%22%2F%3E%3Ccircle%20cx%3D%22300%22%20cy%3D%22300%22%20r%3D%2270%22%20fill%3D%22%23CCFF00%22%20fill-opacity%3D%220.06%22%2F%3E%3Cpath%20d%3D%22M172%20545c0-70%2057-116%20128-116s128%2046%20128%20116%22%20fill%3D%22%23FAFAFA%22%20fill-opacity%3D%220.04%22%2F%3E%3C%2Fsvg%3E";

const FALLBACK_GRADIENTS = [
  "from-[#1D2212] via-[#111114] to-[#09090B]",
  "from-[#111E28] via-[#111114] to-[#09090B]",
  "from-[#1E1E24] via-[#111114] to-[#09090B]",
];

function pickGradient(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) % FALLBACK_GRADIENTS.length;
  }
  return FALLBACK_GRADIENTS[Math.abs(hash)];
}

export function mapPublicUserToCampusProfile(
  u: PublicCampusUser,
  extra?: {
    matchId?: string;
    lastMessageText?: string;
    lastMessageSenderId?: string;
    lastMessageAt?: string;
    unreadCount?: number;
  }
): CampusProfile {
  const validPhotos = (u.photos || []).filter((p) => typeof p === "string" && p.length > 0);
  const fallbackGradient = pickGradient(u.id);

  const slides: ProfileSlide[] =
    validPhotos.length > 0
      ? validPhotos.map((img, idx) => ({
          image: img,
          caption: idx === 0 ? u.name : `${u.name} • ${idx + 1}`,
          fallbackGradient,
          isPlaceholder: false,
        }))
      : [
          {
            image: PLACEHOLDER_SVG,
            caption: "Fotoğraf henüz eklenmedi",
            fallbackGradient,
            isPlaceholder: true,
          },
        ];

  return {
    ...u,
    intent: u.intentMode,
    distance: `${u.university} Kampüsü`,
    slides,
    matchId: extra?.matchId,
    lastMessageText: extra?.lastMessageText,
    lastMessageSenderId: extra?.lastMessageSenderId,
    lastMessageAt: extra?.lastMessageAt,
    unreadCount: extra?.unreadCount ?? 0,
  };
}

export function formatClockTime(iso?: string | null): string {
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

export interface ProfileCompletionItem {
  key: string;
  label: string;
  done: boolean;
}

export function calculateProfileCompletion(user: KampoUser | null): {
  percent: number;
  items: ProfileCompletionItem[];
} {
  if (!user) {
    return { percent: 0, items: [] };
  }

  const hasRealPhoto = Array.isArray(user.photos) && user.photos.some((p) => p.length > 0);
  const hasNameAndDept = Boolean(user.name?.trim() && user.department?.trim());
  const hasBio = Boolean(user.bio && user.bio.trim().length >= 15);
  const hasInterests = Array.isArray(user.interests) && user.interests.length >= 3;
  const hasPrompt = Boolean(user.promptQuestion?.trim() && user.promptAnswer?.trim());

  const items: ProfileCompletionItem[] = [
    { key: "photo", label: "Gerçek profil fotoğrafı yükle", done: hasRealPhoto },
    { key: "dept", label: "Ad ve bölüm bilgisini tamamla", done: hasNameAndDept },
    { key: "bio", label: "Kendini anlatan bir bio yaz (15+ kr.)", done: hasBio },
    { key: "interests", label: "En az 3 ilgi alanı seç", done: hasInterests },
    { key: "prompt", label: "Buz kırıcı soruyu yanıtla", done: hasPrompt },
  ];

  const doneCount = items.filter((i) => i.done).length;
  const percent = Math.round((doneCount / items.length) * 100);

  return { percent, items };
}
