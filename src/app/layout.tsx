import type { Metadata } from "next";
import { Fraunces, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const display = Fraunces({
  subsets: ["latin"],
  display: "swap",
  axes: ["SOFT", "opsz"],
  variable: "--font-display",
});

const body = Inter({
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600"],
  variable: "--font-sans",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "Build in Sydney — a founder's guide to Sydney's startup ecosystem",
  description:
    "How Sydney's startup ecosystem actually works, written by the people building it. Communities, VCs, programs, workspaces, neighbourhoods, immigration. Kept current by the community.",
  openGraph: {
    title: "Build in Sydney",
    description:
      "How Sydney's startup ecosystem actually works, written by the people building it.",
    type: "website",
    url: "https://buildinsyd.com",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable} ${mono.variable}`}
    >
      <body className="antialiased">{children}</body>
    </html>
  );
}
