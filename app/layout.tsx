import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Buyer Hunter — Find the right prospects",
  description: "Your approval-first AI sales workspace. Find relevant prospects, prepare personalized outreach, and stay in control.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}