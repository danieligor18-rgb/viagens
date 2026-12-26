import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { isTheme } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Viagens", template: "%s · Viagens" },
  description: "Organização pessoal de viagens",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { viewportFit: "cover" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const theme = (await cookies()).get("tema")?.value;
  return (
    <html lang="pt-BR" data-theme={isTheme(theme) ? theme : "sistema"}>
      <body>{children}</body>
    </html>
  );
}
