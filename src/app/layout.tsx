import type { Metadata } from "next";
import { Sora, Inter, Atkinson_Hyperlegible, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const sora = Sora({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ui",
  display: "swap",
});

const atkinson = Atkinson_Hyperlegible({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-reading",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Focura — Calm Focus Workspace",
  description:
    "A calm, ADHD-friendly focus workspace built on deep forest-charcoal surfaces, dusty lavender focus cues, and situational typography.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${sora.variable} ${inter.variable} ${atkinson.variable} ${ibmPlexMono.variable}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var m=localStorage.getItem('focura.spoon_mode');if(m==='gentle'||m==='flow'){document.documentElement.dataset.spoonMode=m;}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="font-sans antialiased selection:bg-[#A794C8]/25 selection:text-[#ECEFE8]">
        {children}
      </body>
    </html>
  );
}
