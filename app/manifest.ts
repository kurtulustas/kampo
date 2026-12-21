import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kampo — Kampüs Özel Ağı",
    short_name: "Kampo",
    description: "Sadece .edu.tr öğrencilerine özel kampüs eşleşme ve sosyal ağı.",
    start_url: "/",
    display: "standalone",
    background_color: "#080607",
    theme_color: "#D91424",
    orientation: "portrait",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
