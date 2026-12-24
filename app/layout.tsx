import type { Metadata, Viewport } from "next";

import { Geist, Geist_Mono } from "next/font/google";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://valleyflow-rgv.vercel.app"),
  title: "ValleyFlow — Real-Time Flood Alerts & Live Data for RGV Streets",
  description:
    "Open-source storm drain flood sensors providing real-time water levels and street-level flood alerts across the Rio Grande Valley.",
  openGraph: {
    title: "ValleyFlow — Real-Time Flood Alerts & Live Data for RGV Streets",
    description:
      "Open-source storm drain flood sensors providing real-time water levels and street-level flood alerts across the Rio Grande Valley.",
    siteName: "ValleyFlow",
    images: [
      {
        url: "/valleyflow-cover.jpg",
        width: 1200,
        height: 630,
        alt: "ValleyFlow — Real-Time Flood Alerts & Live Data for RGV Streets",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "ValleyFlow — Real-Time Flood Alerts & Live Data for RGV Streets",
    description:
      "Open-source storm drain flood sensors providing real-time water levels and street-level flood alerts across the Rio Grande Valley.",
    images: ["/valleyflow-cover.jpg"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
