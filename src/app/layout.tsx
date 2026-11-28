import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { ChurchAppShell } from "@/components/church-app-shell";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ministry Pod | New Mercy Church",
  description: "Plan services, coordinate volunteers, and care for your church community.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body><Suspense fallback={<div className="app-shell-fallback"><span>Loading church workspace…</span></div>}><ChurchAppShell>{children}</ChurchAppShell></Suspense></body>
    </html>
  );
}
