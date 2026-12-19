import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LeadHut AI — From One Link to Your Next Customer",
  description: "From One Link to Your Next Customer. LeadHut AI researches relevant business prospects, prepares personalized outreach, and keeps you in control of every send.",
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
