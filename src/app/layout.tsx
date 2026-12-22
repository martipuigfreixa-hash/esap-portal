import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Sora } from "next/font/google";
import { BRAND } from "@/lib/brand";
import "./globals.css";

const sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-sans", weight: ["400", "500", "600", "700"] });
const head = Sora({ subsets: ["latin"], variable: "--font-head", weight: ["600", "700"] });

export const metadata: Metadata = {
  title: BRAND,
  description: "Environmental and social action plans, tracked with your investees and pre-screened by AI",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${sans.variable} ${head.variable}`}>
      <body>{children}</body>
    </html>
  );
}
