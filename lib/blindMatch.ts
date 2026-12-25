/**
 * 21:00–22:00 Europe/Istanbul (UTC+3) Kör Eşleşme Zaman, Buz Kırıcı ve Günlük Ödül Yardımcıları
 */

export const DAILY_STREAK_REWARDS = [15, 20, 25, 30, 40, 50, 75] as const;
export const REFERRAL_REWARD_COINS = 50;
export const BLIND_REVEAL_MESSAGE_THRESHOLD = 5;
export const BLIND_REVEAL_SECONDS_THRESHOLD = 180; // 3 dakika

export const BLIND_ICEBREAKERS = [
  "Kampüste gizli favori kaçış noktan neresi ve neden?",
  "Şu an kulaklığında çalan son şarkı seni ne kadar ele veriyor?",
  "Sabah 08.30 dersine yetişmek mi, gece 03.00'e kadar kütüphane mi?",
  "Kampüs kafesinde tek bir içecek ısmarlama hakkın olsa ne seçerdin?",
  "Finaller bittiği an kampüsten çıkıp ilk yapacağın şey ne olurdu?",
  "Bölümünü tek bir film veya dizi karakteriyle anlatsan kim olurdu?",
  "Kampüste herkesin abarttığı ama senin pek sevmediğin o şey nedir?",
];

export function pickRandomIcebreaker(): string {
  const idx = Math.floor(Math.random() * BLIND_ICEBREAKERS.length);
  return BLIND_ICEBREAKERS[idx] || BLIND_ICEBREAKERS[0];
}

export function generateMysteryAlias(excludeNumber?: number): {
  alias: string;
  num: number;
} {
  let num = Math.floor(11 + Math.random() * 88);
  if (excludeNumber && num === excludeNumber) {
    num = ((num + 17) % 88) + 11;
  }
  return {
    alias: `Gizemli Öğrenci • #${num}`,
    num,
  };
}

export interface IstanbulWindowInfo {
  serverTimeIso: string;
  istanbulClock: string;
  isWindowOpen: boolean;
  /** Pencere kapalıysa 21:00'e kalan sn; açıksa 22:00 kapanışına kalan sn */
  secondsRemaining: number;
}

/**
 * Türkiye yıl boyu sabit UTC+3 (Europe/Istanbul) kullanır.
 */
export function getIstanbulBlindWindow(now = new Date()): IstanbulWindowInfo {
  const utcMs = now.getTime();
  const istanbulMs = utcMs + 3 * 60 * 60 * 1000;
  const istDate = new Date(istanbulMs);

  const hour = istDate.getUTCHours();
  const minute = istDate.getUTCMinutes();
  const second = istDate.getUTCSeconds();

  const hStr = String(hour).padStart(2, "0");
  const mStr = String(minute).padStart(2, "0");
  const sStr = String(second).padStart(2, "0");

  const alwaysOpenOverride = process.env.BLIND_MATCH_ALWAYS_OPEN === "true";
  const isWindowOpen = alwaysOpenOverride || hour === 21;

  const currentSecOfDay = hour * 3600 + minute * 60 + second;
  const openSecOfDay = 21 * 3600;
  const closeSecOfDay = 22 * 3600;

  let secondsRemaining = 0;
  if (hour === 21) {
    secondsRemaining = Math.max(0, closeSecOfDay - currentSecOfDay);
  } else if (currentSecOfDay < openSecOfDay) {
    secondsRemaining = openSecOfDay - currentSecOfDay;
  } else {
    secondsRemaining = 24 * 3600 - currentSecOfDay + openSecOfDay;
  }

  return {
    serverTimeIso: now.toISOString(),
    istanbulClock: `${hStr}:${mStr}:${sStr}`,
    isWindowOpen,
    secondsRemaining,
  };
}

export function formatDurationHms(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const h = String(Math.floor(clamped / 3600)).padStart(2, "0");
  const m = String(Math.floor((clamped % 3600) / 60)).padStart(2, "0");
  const s = String(clamped % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}
