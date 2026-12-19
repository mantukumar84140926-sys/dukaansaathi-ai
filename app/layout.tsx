import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LeadHut AI — Find the right prospects",
  description: "LeadHut AI is your approval-first sales workspace. Find relevant prospects, prepare personalized outreach, and stay in control.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        {children}
        <footer className="creator-credit" aria-label="Developer credit">
          <span className="creator-credit-line" />
          <p>Designed &amp; developed with care by</p>
          <strong>RITESH <span>×</span> ARCHANA</strong>
          <small>MADE TO BUILD WHAT&apos;S NEXT</small>
        </footer>
      </body>
    </html>
  );
}
