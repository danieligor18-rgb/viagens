import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { isTheme } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Viagens", template: "%s · Viagens" },
  description: "Organização pessoal de viagens",
  // No iPhone, abre em tela cheia quando adicionado à Tela de Início.
  appleWebApp: { capable: true, title: "Viagens" },
  icons: { icon: "/icones/32.png", apple: "/icones/apple.png" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f6f5" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1615" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const theme = (await cookies()).get("tema")?.value;
  return (
    <html lang="pt-BR" data-theme={isTheme(theme) ? theme : "sistema"}>
      <body>{children}</body>
    </html>
  );
}
