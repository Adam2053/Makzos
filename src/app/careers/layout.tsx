import type { Viewport } from "next";
import { Manrope } from "next/font/google";
import localFont from "next/font/local";
import styles from "./careers.module.css";

const text = Manrope({ subsets: ["latin"], variable: "--font-text", display: "swap" });
const display = localFont({
  src: "./Boomme.woff2",
  variable: "--font-display",
  display: "swap",
  adjustFontFallback: false,
});

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function CareersLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <main className={`${text.variable} ${display.variable} ${styles.page}`}>
      {children}
    </main>
  );
}
