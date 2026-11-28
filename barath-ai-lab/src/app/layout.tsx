import type { Metadata, Viewport } from "next";
import "@fontsource/poppins/latin-300.css";
import "@fontsource/poppins/latin-400.css";
import "@fontsource/poppins/latin-700.css";
import "@fontsource/poppins/latin-800.css";
import "@fontsource/roboto-mono/latin-300.css";
import "@fontsource/roboto-mono/latin-400.css";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import { profile } from "@/data/profile";
import { Providers } from "@/components/layout/Providers";

export const metadata: Metadata = {
  title: `${profile.name} — ${profile.role}`,
  description: profile.about.subtitle,
  openGraph: {
    title: `${profile.name} — ${profile.role}`,
    description: profile.about.subtitle,
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#030303",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Marks JS as available before first paint so reveal states never flash. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>
        <a href="#about" className="skip-link">
          Skip to content
        </a>
        <Providers>{children}</Providers>
        <Analytics />
      </body>
    </html>
  );
}
