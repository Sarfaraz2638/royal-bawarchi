import type { Metadata, Viewport } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Royal Bawarchi — Nawabi Tiffin Service & Catering",
  description:
    "Authentic Hyderabadi Nawabi weekly tiffin subscriptions (Tuesday & Friday delivery) and bespoke event tray catering by Royal Bawarchi.",
};

export const viewport: Viewport = {
  themeColor: "#0B2447",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${playfair.variable}`}
    >
      <body className="min-h-screen bg-cream-50 text-neutral-900 antialiased selection:bg-gold-500/20 selection:text-navy-900">
        {children}
      </body>
    </html>
  );
}
