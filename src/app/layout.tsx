import type { Metadata } from "next";
import { Literata } from "next/font/google";
import "./globals.css";

const literata = Literata({ subsets: ["latin"], variable: "--font-literata", weight: ["400", "600"] });

export const metadata: Metadata = {
  title: "ESAP portal",
  description: "Environmental and social action plan tracking with AI evidence review",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={literata.variable}>
      <body>{children}</body>
    </html>
  );
}
