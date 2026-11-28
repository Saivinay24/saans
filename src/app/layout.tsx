/** Root layout: document language, the legible font, metadata and the stylesheet entry. */
import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible, Bricolage_Grotesque } from "next/font/google";
import "./globals.css";

/** Atkinson Hyperlegible was designed for low-vision readers; it carries all body text. */
const body = Atkinson_Hyperlegible({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-body",
  display: "swap",
});
const display = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-display",
  display: "swap",
});

/** Page title and description for search results and link previews. */
export const metadata: Metadata = {
  title: "Saans: your family's smog-season plan",
  description:
    "Live air quality, the cleanest hours for your family's day, indoor fixes and lower-emission swaps, explained in your language.",
};

/** Mobile viewport and the browser chrome colour, matching the page background. */
export const viewport: Viewport = { themeColor: "#eef2f4", width: "device-width", initialScale: 1 };

/** The document shell: English by default, with the body and display fonts loaded. */
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${body.variable} ${display.variable}`}>
      <body>
        <a className="skip-link" href="#main">
          Skip to the planner
        </a>
        {children}
      </body>
    </html>
  );
}
