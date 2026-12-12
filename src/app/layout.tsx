import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "SkillBridge — University of Lahore Skill Marketplace",
  description:
    "Where Skills Meet Opportunities. Discover verified student and faculty talent, analyze CVs with AI, and match skills to university projects.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen bg-[#F4F7F9] font-sans text-[#202B33]">
        {children}
      </body>
    </html>
  );
}
