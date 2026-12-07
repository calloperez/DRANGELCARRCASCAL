import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/600.css";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Plastic Surgery Pro · Dr. Ángel Carrascal",
    template: "%s · Plastic Surgery Pro",
  },
  description: "Gestión clínica y administrativa para cirugía plástica.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/brand/monograma.png", apple: "/icon-192.png" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#0b1626",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CO">
      <body>{children}</body>
    </html>
  );
}
