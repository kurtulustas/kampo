import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kampo — Kampüs Özel Ağı",
  description: "Sadece .edu.tr üniversite öğrencilerine özel kampüs eşleşme ve sosyal ağı.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Kampo",
  },
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#080607",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <body className="bg-[#080607] text-[#F8F4F0] antialiased">{children}</body>
    </html>
  );
}
