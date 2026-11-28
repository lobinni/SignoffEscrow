import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Manrope, Syne, DM_Mono } from "next/font/google";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-syne",
  display: "swap",
});

const dmMono = DM_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-dm-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Signoff Desk — text deliverable escrow with consensus sign-off",
  description:
    "Fund an immutable text deliverable, agree the acceptance criteria, and release payment only after a passing consensus sign-off and challenge window.",
  authors: [{ name: "Signoff Escrow", url: "https://github.com/lobinni/SignoffEscrow" }],
  creator: "Signoff Escrow",
  keywords: ["escrow", "consensus", "GenLayer", "text deliverable", "sign-off"],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className={`${manrope.variable} ${syne.variable} ${dmMono.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
