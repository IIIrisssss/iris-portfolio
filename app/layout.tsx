import type { Metadata } from "next";
import { Questrial, Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { LanguageProvider } from "@/components/LanguageProvider";
import { CustomCursor } from "@/components/CustomCursor";
import { TopNav } from "@/components/TopNav";

const questrial = Questrial({
  variable: "--font-headline",
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-body",
  weight: ["400", "500", "600", "700", "800"],
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Iris’s Portfolio · LIYAN",
  description:
    "Creative design portfolio of Li Yan (Iris) · Global visual design, illustration and AIGC.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${questrial.variable} ${inter.variable}`}>
      <body>
        <ThemeProvider>
          <LanguageProvider>
            <CustomCursor />
            <TopNav />
            {children}
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
