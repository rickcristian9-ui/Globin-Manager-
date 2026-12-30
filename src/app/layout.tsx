import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = { title: "GLOBIN MANAGER", description: "Exército Brasileiro do Globin", manifest: "/manifest.json", icons: { icon: "/icons/favicon.png", apple: "/icons/apple-180.png" }, openGraph: { title: "GLOBIN MANAGER", description: "Exército Brasileiro do Globin", images: ["/logo.jpg"] }, appleWebApp: { capable: true, title: "GLOBIN" } };
export const viewport: Viewport = { themeColor: "#000000", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="pt-BR" suppressHydrationWarning><body>{children}</body></html>;
}
