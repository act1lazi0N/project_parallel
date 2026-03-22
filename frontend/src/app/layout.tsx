import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { TooltipProvider } from "@/components/ui/tooltip";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Parallel - Real-Time Collaboration & Video Chat",
  description:
    "Real-time collaboration platform with WebSocket chat, WebRTC video calls, and screen sharing",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased dark`}>
      <body className="min-h-full flex flex-col font-sans bg-zinc-950 text-white">
        <TooltipProvider>{children}</TooltipProvider>
      </body>
    </html>
  );
}
