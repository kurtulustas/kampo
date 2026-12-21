import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { prisma } from "@/lib/prisma";

function getSecretKey() {
  const secret = process.env.JWT_SECRET || "kampo-dev-fallback-secret-key-change-in-prod";
  return new TextEncoder().encode(secret);
}

async function getUserIdFromRequest(req: NextRequest): Promise<string | null> {
  const token = req.cookies.get("kampo_session")?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return typeof payload.userId === "string" ? payload.userId : null;
  } catch {
    return null;
  }
}

const SEED_CAMPUS_USERS = [
  {
    email: "defne.mimarlik@stu.adu.edu.tr",
    university: "ADU",
    faculty: "Mimarlık Fakültesi",
    department: "İç Mimarlık • 3. Sınıf",
    name: "Defne",
    age: 21,
    bio: "Stüdyo teslimlerinden sağ çıkabilirsem akşamüstü iyi bir kahve ve plansız bir yürüyüş her şeyi çözer.",
    intentMode: "DATING",
    hideSameDepartment: true,
    interests: ["Gece Kahvesi", "Sinema", "Analog Fotoğraf"],
    promptQuestion: "Beni bir saniyede kazanan detay",
    promptAnswer: "Gürültülü mekanlar yerine loş ışıklı, müziği abartmayan köşe masaları seçmesi.",
    isVerified: true,
    isOnboarded: true,
  },
  {
    email: "zeynep.muh@stu.adu.edu.tr",
    university: "ADU",
    faculty: "Mühendislik Fakültesi",
    department: "Bilgisayar Müh. • 2. Sınıf",
    name: "Zeynep",
    age: 20,
    bio: "Vize haftası kütüphanede sessiz masa kapmaca. Arada kulaklığı çıkarıp 15 dakika sohbet edecek biri fena olmaz.",
    intentMode: "STUDY_COFFEE",
    hideSameDepartment: true,
    interests: ["Filtre Kahve", "Gece Kütüphanesi", "Müzik"],
    promptQuestion: "Hafta sonu ideal planım",
    promptAnswer: "Sabah geç kahvaltı, öğleden sonra yeni bir kafe keşfi, akşam film.",
    isVerified: true,
    isOnboarded: true,
  },
  {
    email: "selin.iibf@stu.adu.edu.tr",
    university: "ADU",
    faculty: "İİBF",
    department: "Uluslararası İlişkiler • 4. Sınıf",
    name: "Selin",
    age: 22,
    bio: "Son seneyi sadece dersle geçirmek istemiyorum. Canlı müzik, akşam koşusu ya da ani İzmir planlarına varım.",
    intentMode: "EVENT_BUDDY",
    hideSameDepartment: true,
    interests: ["Konser", "İspanyolca", "Koşu"],
    promptQuestion: "Şu an dilimden düşmeyen enerji",
    promptAnswer: "Gece sürüşünde camları açtıracak sert bass'lı parçalar.",
    isVerified: true,
    isOnboarded: true,
  },
];

export async function GET(req: NextRequest) {
  try {
    const currentUserId = await getUserIdFromRequest(req);
    const { searchParams } = new URL(req.url);
    const intent = searchParams.get("intent") || "ALL";

    let currentUser = currentUserId
      ? await prisma.user.findUnique({ where: { id: currentUserId } })
      : null;

    const targetUniversity = currentUser?.university || "ADU";

    const existingCandidatesCount = await prisma.user.count({
      where: {
        university: targetUniversity,
        isOnboarded: true,
        ...(currentUser ? { id: { not: currentUser.id } } : {}),
      },
    });

    if (existingCandidatesCount === 0) {
      for (const seed of SEED_CAMPUS_USERS) {
        await prisma.user.upsert({
          where: { email: seed.email },
          update: { isOnboarded: true, isVerified: true, university: targetUniversity },
          create: { ...seed, university: targetUniversity },
        });
      }
      if (currentUserId) {
        currentUser = await prisma.user.findUnique({ where: { id: currentUserId } });
      }
    }

    const alreadySwipedIds = currentUser
      ? (
          await prisma.swipe.findMany({
            where: { fromUserId: currentUser.id },
            select: { toUserId: true },
          })
        ).map((s) => s.toUserId)
      : [];

    const candidates = await prisma.user.findMany({
      where: {
        university: targetUniversity,
        isOnboarded: true,
        ...(currentUser ? { id: { notIn: [currentUser.id, ...alreadySwipedIds] } } : {}),
        ...(intent !== "ALL" ? { intentMode: intent } : {}),
      },
      orderBy: { createdAt: "asc" },
    });

    const myDept = currentUser?.department?.toLowerCase().trim() || "";
    const shouldHideSameDept = currentUser?.hideSameDepartment ?? true;

    const filtered = candidates.filter((person) => {
      if (shouldHideSameDept && myDept && person.department) {
        if (person.department.toLowerCase().includes(myDept)) {
          return false;
        }
      }
      return true;
    });

    const myInterests = new Set(currentUser?.interests || []);
    const enriched = filtered.map((person) => {
      const common = person.interests.filter((tag) => myInterests.has(tag));
      const baseScore = 76 + ((person.name?.length || 5) * 3) % 18;
      const bonus = Math.min(common.length * 4, 12);
      return {
        ...person,
        matchScore: Math.min(baseScore + bonus, 98),
        commonInterests: common.length > 0 ? common : person.interests.slice(0, 3),
      };
    });

    return NextResponse.json({ candidates: enriched });
  } catch (err) {
    console.error("[discover GET error]", err);
    return NextResponse.json({ error: "Adaylar getirilemedi." }, { status: 500 });
  }
}
