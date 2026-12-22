export type ShopCategory = "crown" | "frame" | "badge" | "boost";

export interface ShopItem {
  id: string;
  category: ShopCategory;
  name: string;
  description: string;
  priceCoins: number;
  icon: string;
  vipFree?: boolean;
  adminOnly?: boolean;
  previewClass: string;
}

export const SHOP_ITEMS: ShopItem[] = [
  // HAREKETLİ TAÇLAR
  {
    id: "gold_crown",
    category: "crown",
    name: "Kraliyet Altın Tacı",
    description: "Profil fotoğrafının üzerinde süzülen parlak altın taç.",
    priceCoins: 150,
    icon: "👑",
    vipFree: true,
    previewClass: "kampo-crown-float text-amber-300 drop-shadow-[0_0_10px_rgba(251,191,36,0.9)]",
  },
  {
    id: "flame_crown",
    category: "crown",
    name: "Alevli İmparator",
    description: "Ateş efektli parlayan taç, Keşfet'te anında fark edilir.",
    priceCoins: 250,
    icon: "🔥",
    previewClass: "kampo-crown-float text-orange-400 drop-shadow-[0_0_12px_rgba(249,115,22,0.95)]",
  },
  {
    id: "cyber_halo",
    category: "crown",
    name: "Mor Cyber Hale",
    description: "Neon mor parıltılı süzülen özel hale.",
    priceCoins: 220,
    icon: "✨",
    previewClass: "kampo-crown-float text-fuchsia-300 drop-shadow-[0_0_12px_rgba(217,70,239,0.95)]",
  },
  {
    id: "founder_crown",
    category: "crown",
    name: "Kurucu Elmas Tacı",
    description: "Sadece Kampo Kurucusu ve Adminlere özel elmas taç.",
    priceCoins: 999,
    icon: "💎",
    adminOnly: true,
    previewClass: "kampo-crown-float text-cyan-300 drop-shadow-[0_0_14px_rgba(34,211,238,0.95)]",
  },

  // HAREKETLİ ÇERÇEVELER
  {
    id: "gold_spin",
    category: "frame",
    name: "Altın Aura Çerçeve",
    description: "Profilinin etrafında parlayan altın halka.",
    priceCoins: 140,
    icon: "🟡",
    vipFree: true,
    previewClass: "kampo-frame-gold",
  },
  {
    id: "fire_neon",
    category: "frame",
    name: "Alevli Neon Halka",
    description: "Nefes alan kırmızı-turuncu ateş çerçevesi.",
    priceCoins: 190,
    icon: "🔴",
    previewClass: "kampo-frame-fire",
  },
  {
    id: "cyber_aura",
    category: "frame",
    name: "Galaksi Neon Çerçeve",
    description: "Mor-mavi geçişli dinamik neon aura.",
    priceCoins: 220,
    icon: "🟣",
    previewClass: "kampo-frame-cyber",
  },

  // ÖZEL ROZETLER (ÇOKLU YAN YANA TAKILABİLİR)
  {
    id: "vip",
    category: "badge",
    name: "VIP Rozeti",
    description: "İsminin yanında parlayan altın VIP etiketi.",
    priceCoins: 200,
    icon: "👑 VIP",
    vipFree: true,
    previewClass: "bg-gradient-to-r from-amber-400 to-yellow-500 text-black font-bold",
  },
  {
    id: "icon",
    category: "badge",
    name: "En Gözde Rozeti",
    description: "Kampüsün en çok dikkat çeken üyelerine özel ateş rozeti.",
    priceCoins: 180,
    icon: "🔥 EN GÖZDE",
    previewClass: "bg-gradient-to-r from-orange-500 to-rose-600 text-white font-bold",
  },
  {
    id: "diamond",
    category: "badge",
    name: "Elit Üye",
    description: "Mavi elmas parıltılı prestij rozeti.",
    priceCoins: 300,
    icon: "💎 ELİT",
    previewClass: "bg-gradient-to-r from-cyan-400 to-blue-600 text-white font-bold",
  },
  {
    id: "founder",
    category: "badge",
    name: "Kurucu Rozeti",
    description: "Kampo kurucusuna özel parlayan rozet.",
    priceCoins: 999,
    icon: "⚡ KURUCU",
    adminOnly: true,
    previewClass: "bg-gradient-to-r from-red-500 via-amber-400 to-red-500 text-black font-extrabold",
  },

  // BOOST
  {
    id: "spotlight_30",
    category: "boost",
    name: "30 Dk Spotlight Boost",
    description: "Keşfet akışında kampüsteki herkesin en üstüne çık!",
    priceCoins: 100,
    icon: "🚀",
    previewClass: "bg-gradient-to-r from-rose-500 to-amber-500 text-white",
  },
];

export const COIN_PACKAGES = [
  { id: "pack_200", coins: 200, priceTl: 49, label: "Başlangıç", popular: false },
  { id: "pack_550", coins: 550, priceTl: 119, label: "Kampüs Popüler", popular: true },
  { id: "pack_1400", coins: 1400, priceTl: 249, label: "Kraliyet Paketi", popular: false },
];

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
