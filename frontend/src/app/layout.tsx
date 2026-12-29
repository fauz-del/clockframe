import type { Metadata } from "next";
import {
  Space_Grotesk,
  JetBrains_Mono,
  Instrument_Serif,
} from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space",
  weight: ["400", "500", "600", "700"],
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  variable: "--font-instrument",
  weight: ["400"],
  style: ["normal", "italic"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-code",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "CloakFrame | Anti-AI Motion Shield & Cryptographic Provenance",
  description:
    "Protect short-form videos from AI motion-scraping and embed compression-proof cryptographic ownership certificates.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="scroll-smooth">
      <body
        className={`${spaceGrotesk.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable} bg-bone text-ink antialiased selection:bg-signal selection:text-white`}
      >
        <div className="min-h-screen bg-editorial-paper">
          {children}
        </div>
      </body>
    </html>
  );
}
