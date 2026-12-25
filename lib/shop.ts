export type ShopCategory = "crown" | "frame" | "badge" | "boost";

export interface ShopItem {
  id: string;
  category: ShopCategory;
  name: string;
  description: string;
  priceCoins: number;
  /** Editoryal rozet metni veya kısa kod (emoji içermez) */
  icon: string;
  /** Ürün vitrini ve Hero Stage spot ışığı rengi */
  accentHex: string;
  vipFree?: boolean;
  adminOnly?: boolean;
  previewClass: string;
}

export const SHOP_ITEMS: ShopItem[] = [
  // === KOLEKSİYONLUK SVG AVATAR DEKORASYONLARI (activeCrown — geriye dönük ID uyumlu) ===
  {
    id: "gold_crown",
    category: "crown",
    name: "Yörünge (Orbit)",
    description: "Avatarını 3B saran parlak turkuaz-lime yörünge halkası ve kuyruklu yıldız.",
    priceCoins: 150,
    icon: "ORBIT",
    accentHex: "#38BDF8",
    vipFree: true,
    previewClass: "text-[#38BDF8]",
  },
  {
    id: "flame_crown",
    category: "crown",
    name: "Kıvılcım Halkası (Solar Flare)",
    description: "Sıcak kehribar-mercan plazma yayları ve yükselen parlak kor kristalleri.",
    priceCoins: 250,
    icon: "FLARE",
    accentHex: "#FB923C",
    previewClass: "text-orange-400",
  },
  {
    id: "cyber_halo",
    category: "crown",
    name: "Prizma Hale (Prism Halo)",
    description: "Başının üzerinde süzülen parlak cam-mor ve turkuaz çift katmanlı hale.",
    priceCoins: 220,
    icon: "PRISM",
    accentHex: "#C084FC",
    previewClass: "text-purple-400",
  },
  {
    id: "night_owl",
    category: "crown",
    name: "Gece Kuşu (Nocturne)",
    description: "Parlayan gümüş-altın hilal ve göz kırpan takımyıldız kristalleri.",
    priceCoins: 180,
    icon: "NOCTURNE",
    accentHex: "#818CF8",
    previewClass: "text-indigo-400",
  },
  {
    id: "vinyl_vibe",
    category: "crown",
    name: "Lo-Fi Frekans (Audio Wave)",
    description: "Neon zümrüt-turkuaz stüdyo kemeri ve canlı hareket eden ses spektrumu.",
    priceCoins: 200,
    icon: "LO-FI",
    accentHex: "#2DD4BF",
    previewClass: "text-teal-400",
  },
  {
    id: "founder_crown",
    category: "crown",
    name: "Kurucu Mührü (Founder Apex)",
    description: "Sadece Kampo Kurucusu ve Adminlere özel altın & buz elması kraliyet tacı.",
    priceCoins: 999,
    icon: "APEX",
    accentHex: "#FBBF24",
    adminOnly: true,
    previewClass: "text-amber-300",
  },

  // === HAREKETLİ AVATAR ÇERÇEVELERİ (activeFrame — geriye dönük ID uyumlu) ===
  {
    id: "gold_spin",
    category: "frame",
    name: "Sıvı Krom (Liquid Chrome)",
    description: "Akıcı konik ışık kırılmalarıyla dönen ayna parlaklığında platin halka.",
    priceCoins: 140,
    icon: "CHROME",
    accentHex: "#E4E4E7",
    vipFree: true,
    previewClass: "kampo-frame-chrome",
  },
  {
    id: "fire_neon",
    category: "frame",
    name: "Elektrik Lime (Volt Ring)",
    description: "Nefes alan yüksek enerjili volt-zümrüt neon çerçeve.",
    priceCoins: 190,
    icon: "VOLT",
    accentHex: "#CCFF00",
    previewClass: "kampo-frame-volt",
  },
  {
    id: "cyber_aura",
    category: "frame",
    name: "Analog VHS / Glitch",
    description: "Turkuaz ve kızıl-macenta RGB kromatik sapmalı siber halka.",
    priceCoins: 220,
    icon: "GLITCH",
    accentHex: "#F43F5E",
    previewClass: "kampo-frame-vhs",
  },
  {
    id: "prism_glass",
    category: "frame",
    name: "Prizma Kırılması (Iridescent)",
    description: "Çok renkli holografik spektrum geçişli kristal çerçeve.",
    priceCoins: 240,
    icon: "GLASS",
    accentHex: "#C084FC",
    previewClass: "kampo-frame-prism",
  },

  // === BUZLU CAM / MÜCEVHER ÇOKLU ROZETLER (activeBadge — yan yana çoklu takılabilir) ===
  {
    id: "vip",
    category: "badge",
    name: "VIP Üye Rozeti",
    description: "İsminin yanında parlayan şampanya-altın buzlu cam VIP etiketi.",
    priceCoins: 200,
    icon: "VIP",
    accentHex: "#FBBF24",
    vipFree: true,
    previewClass:
      "bg-amber-400/14 border border-amber-300/45 text-amber-200 shadow-[0_0_10px_rgba(251,191,36,0.14)]",
  },
  {
    id: "icon",
    category: "badge",
    name: "En Gözde Rozeti",
    description: "Kampüsün en çok dikkat çeken profillerine özel mercan-kızıl mücevher rozet.",
    priceCoins: 180,
    icon: "EN GÖZDE",
    accentHex: "#FB7185",
    previewClass:
      "bg-rose-500/15 border border-rose-400/45 text-rose-200 shadow-[0_0_10px_rgba(244,63,94,0.15)]",
  },
  {
    id: "diamond",
    category: "badge",
    name: "Elit Kulüp Rozeti",
    description: "Buz mavisi holografik kristal kesim prestij etiketi.",
    priceCoins: 300,
    icon: "ELİT",
    accentHex: "#38BDF8",
    previewClass:
      "bg-sky-400/15 border border-sky-300/45 text-sky-200 shadow-[0_0_10px_rgba(56,189,248,0.15)]",
  },
  {
    id: "night_badge",
    category: "badge",
    name: "Gece Kuşu Rozeti",
    description: "Gece kampüsü ve kütüphane tayfasına özel safir-indigo rozet.",
    priceCoins: 160,
    icon: "GECE KUŞU",
    accentHex: "#818CF8",
    previewClass:
      "bg-indigo-400/15 border border-indigo-300/40 text-indigo-200 shadow-[0_0_10px_rgba(129,140,248,0.14)]",
  },
  {
    id: "founder",
    category: "badge",
    name: "Kurucu Rozeti",
    description: "Kampo kurucusuna özel prizmatik altın-turkuaz apeks mührü.",
    priceCoins: 999,
    icon: "KURUCU",
    accentHex: "#FBBF24",
    adminOnly: true,
    previewClass:
      "bg-gradient-to-r from-amber-400/18 via-sky-400/16 to-amber-400/18 border border-amber-300/55 text-amber-100 shadow-[0_0_12px_rgba(251,191,36,0.2)]",
  },

  // === BOOST ===
  {
    id: "spotlight_30",
    category: "boost",
    name: "30 Dk Spotlight Boost",
    description: "Keşfet akışında kampüsteki tüm öğrencilerin en üst sırasına yerleş.",
    priceCoins: 100,
    icon: "BOOST",
    accentHex: "#CCFF00",
    previewClass: "bg-[#CCFF00]/15 border border-[#CCFF00]/45 text-[#CCFF00]",
  },
];

export interface CoinPackage {
  id: string;
  coins: number;
  bonusCoins?: number;
  priceTl: number;
  label: string;
  popular: boolean;
}

export const COIN_PACKAGES: CoinPackage[] = [
  { id: "pack_200", coins: 200, priceTl: 49, label: "Başlangıç Paketi", popular: false },
  {
    id: "pack_550",
    coins: 550,
    bonusCoins: 50,
    priceTl: 119,
    label: "Kampüs Popüler",
    popular: true,
  },
  {
    id: "pack_1400",
    coins: 1400,
    bonusCoins: 200,
    priceTl: 249,
    label: "Koleksiyoner Paketi",
    popular: false,
  },
];

export const VIP_PLAN = {
  id: "vip_monthly",
  name: "Kampo VIP All-Access",
  priceTl: 149,
  periodLabel: "Aylık",
  badge: "ALL-ACCESS",
  perks: [
    "Seni Beğenenler listesini bulanıklık olmadan gör ve tek dokunuşla eşleş",
    "Sınırsız ücretsiz Altın Not paylaşımı (her notta 30 Coin tasarruf)",
    "Yörünge (Orbit), Sıvı Krom Çerçeve ve VIP Rozeti anında ücretsiz",
    "Keşfet akışında öncelikli görünürlük ve metalik isim ışıltısı",
  ],
};

export const GOLDEN_NOTE_COST = 30;

export function getPaymentCheckoutUrl(
  itemKey: string,
  userEmail?: string | null
): string | null {
  const vipUrl = process.env.NEXT_PUBLIC_VIP_PAYMENT_URL?.trim();
  const baseUrl = process.env.NEXT_PUBLIC_PAYMENT_URL?.trim();

  const target = itemKey === "vip_monthly" && vipUrl ? vipUrl : baseUrl;
  if (!target) return null;

  try {
    const url = new URL(target);
    url.searchParams.set("plan", itemKey);
    if (userEmail) {
      url.searchParams.set("email", userEmail);
    }
    return url.toString();
  } catch {
    return target;
  }
}

export function getShopItem(id?: string | null): ShopItem | undefined {
  if (!id) return undefined;
  return SHOP_ITEMS.find((i) => i.id === id);
}

export function parseBadges(raw?: string | null): ShopItem[] {
  if (!raw) return [];
  const ids = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return ids
    .map((id) => SHOP_ITEMS.find((i) => i.id === id && i.category === "badge"))
    .filter((i): i is ShopItem => Boolean(i));
}

export function hasBadge(raw: string | null | undefined, id: string): boolean {
  if (!raw) return false;
  return raw
    .split(",")
    .map((s) => s.trim())
    .includes(id);
}
