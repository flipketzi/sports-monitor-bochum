import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import type { ReactNode } from "react";
import { isDemoMode } from "@/server/container";
import "./globals.css";

// Variable Schrift mit Breitenachse: schmal für Überschriften und Zeiten, normal für Text.
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });

export const metadata: Metadata = {
  title: "Sports Monitor – Tennis Bochum",
  description: "Freie Tennisplätze der Bochumer Vereine auf einen Blick",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f3d2a",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="de" className={archivo.variable}>
      <body className="min-h-screen bg-surface font-sans text-ink antialiased">
        {isDemoMode() && (
          <p
            role="note"
            className="bg-ball px-4 py-1.5 text-center text-sm font-semibold text-on-ball"
          >
            Demo-Modus: erfundene Belegungen, keine echten Buchungsdaten
          </p>
        )}
        {children}
      </body>
    </html>
  );
}
