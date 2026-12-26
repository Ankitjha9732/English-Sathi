import type { Metadata, Viewport } from "next";
import {
  Inter,
  Literata,
  Lora,
  Noto_Sans_Devanagari,
  Noto_Serif_Devanagari,
} from "next/font/google";
import "./globals.css";
import Providers from "./providers";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const literata = Literata({
  subsets: ["latin"],
  variable: "--font-literata",
  display: "swap",
});

const lora = Lora({
  subsets: ["latin"],
  variable: "--font-lora",
  display: "swap",
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

const notoSerifDev = Noto_Serif_Devanagari({
  subsets: ["devanagari"],
  variable: "--font-noto-serif-dev",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const notoSansDev = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  variable: "--font-noto-sans-dev",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "English Sathi — Read. Tap. Understand.",
  description:
    "A calm personal app for reading English and Hindi books, translating any word instantly, and practising speaking, writing and conversation every day.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F7F1E3",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body
        className={`${inter.variable} ${literata.variable} ${lora.variable} ${notoSerifDev.variable} ${notoSansDev.variable} bg-bg font-sans text-ink antialiased`}
      >
        <Providers>
          <main>{children}</main>
        </Providers>
      </body>
    </html>
  );
}
