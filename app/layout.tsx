import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LeadHunt AI — Find the right prospects",
  description: "LeadHunt AI is your approval-first sales workspace. Find relevant prospects, prepare personalized outreach, and stay in control.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}