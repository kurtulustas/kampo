import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ToastProvider } from "./components/ToastProvider";

const siteUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() || "https://kampo.live";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: "Kampo",
  title: {
    default: "Kampo — Sadece .edu.tr Öğrencilerine Özel Kampüs Sosyal Ağı",
    template: "%s | Kampo",
  },
  description:
    "Üniversite e-postanı doğrula, aynı kampüsteki gerçek öğrencilerle eşleş, 21.00 Kör Eşleşme'ye katıl ve Kampüs Nabzı'nı yakala.",
  keywords: [
    "kampo",
    "kampüs sosyal ağı",
    "üniversite arkadaşlık",
    "edu.tr",
    "kampüs eşleşme",
    "öğrenci ağı",
  ],
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Kampo",
  },
  openGraph: {
    type: "website",
    locale: "tr_TR",
    url: siteUrl,
    siteName: "Kampo",
    title: "Kampo — Kampüs Özel Sosyal & Eşleşme Ağı",
    description:
      "Sadece doğrulanmış .edu.tr öğrencileri, sıfır sahte hesap. Kampüsündeki frekansı yakala.",
    images: [
      {
        url: "/og-cover.svg",
        width: 1200,
        height: 630,
        alt: "Kampo — Kampüs Özel Sosyal & Eşleşme Ağı",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kampo — Kampüs Özel Sosyal & Eşleşme Ağı",
    description:
      "Sadece doğrulanmış .edu.tr öğrencilerine özel kampüs eşleşme, 21.00 Kör Eşleşme ve sosyal ağı.",
    images: ["/og-cover.svg"],
  },
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#09090B",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" className="dark">
      <body className="bg-[#070709] text-[#FAFAFA] antialiased selection:bg-[#CCFF00] selection:text-[#09090B]">
        <div
          aria-hidden="true"
          className="kampo-grain pointer-events-none fixed inset-0 z-[100] opacity-[0.035] mix-blend-overlay"
        />
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
