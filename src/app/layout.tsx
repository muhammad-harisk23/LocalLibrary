import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "sonner";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: true,
  viewportFit: "cover",
  themeColor: "#F7F7F5",
};

export const metadata: Metadata = {
  title: "Reading OS - Personal Reading Operating System",
  description: "A Personal Reading Operating System. Organize, continue, remember, and finish everything you read.",
  keywords: ["Reading OS", "PDF reader", "reading tracker", "reading completion", "reading companion", "reading goals"],
  authors: [{ name: "Reading OS" }],
  manifest: "/manifest.json",
  // SVG is the canonical icon; PNGs (icon-192.png, icon-512.png) are generated
  // from it via scripts/generate-icons.mjs and exist alongside.
  // Apple requires PNG for apple-touch-icon — SVG is not reliably supported.
  icons: {
    icon: "/icons/icon.svg",
    apple: "/icons/icon-192.png",
  },
  other: {
    "mobile-web-app-capable": "yes",
    "apple-mobile-web-app-capable": "yes",
    "apple-mobile-web-app-status-bar-style": "default",
  },
};

export const dynamic = 'force-dynamic';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster richColors position="top-right" />
        <Analytics />
      </body>
    </html>
  );
}
