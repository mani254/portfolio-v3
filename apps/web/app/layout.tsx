import ChatWidget from "@/components/chat/ChatWidget";
import Cursor from "@/components/common/Cursor";
import Footer from "@/components/common/Footer";
import MobileNav from "@/components/common/MobileNav";
import Sidebar from "@/components/common/Sidebar";
import SmoothScroll from "@/components/common/SmoothScroll";
import { Providers } from "@/components/providers";
import type { Metadata } from "next";
import { Geist, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:1234"
  ),
  title: {
    default: "Sai Manikanta — Full-Stack & Systems Engineer",
    template: "%s | Sai Manikanta",
  },
  description:
    "Full-stack software engineer with 3+ years of experience architecting scalable web platforms, real-time systems, and AI-powered products.",
  openGraph: {
    title: "Sai Manikanta — Full-Stack & Systems Engineer",
    description:
      "Full-stack software engineer with 3+ years of experience building scalable web applications and production systems.",
    url: "/",
    siteName: "Sai Manikanta",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Sai Manikanta — Full-Stack & Systems Engineer",
    description:
      "Full-stack software engineer with 3+ years of experience building scalable web applications and production systems.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

const THEME_INIT_SCRIPT = `
(function () {
  try {
    var stored = localStorage.getItem('portfolio-theme');
    var root = document.documentElement;
    if (stored === 'light') {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    } else {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    }
  } catch (e) {
    document.documentElement.classList.add('dark');
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`dark ${geist.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body
        suppressHydrationWarning
        className="antialiased w-full overflow-x-hidden bg-background text-foreground"
      >
        <Providers>
          <SmoothScroll>
            {/* Custom cursor */}
            <Cursor />

            {/* Desktop sidebar (fixed, 240px wide) */}
            <Sidebar />

            {/* Subtle cool ambient depth */}
            <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden select-none">
              <div className="absolute -top-[12%] -left-[8%] w-[50vw] h-[50vw] max-w-[650px] max-h-[650px] rounded-full bg-gradient-to-br from-sky-500/7 via-slate-500/4 to-transparent blur-3xl animate-ambient-1" />
              <div className="absolute top-[25%] -right-[10%] w-[45vw] h-[45vw] max-w-[600px] max-h-[600px] rounded-full bg-gradient-to-bl from-indigo-400/6 via-blue-500/3 to-transparent blur-3xl animate-ambient-2" />
              <div className="absolute -bottom-[15%] left-[25%] w-[40vw] h-[40vw] max-w-[500px] max-h-[500px] rounded-full bg-gradient-to-tr from-cyan-500/5 via-slate-500/3 to-transparent blur-3xl" />
            </div>

            {/* Main content area — offset by sidebar on md+ */}
            <div className="md:pl-[240px] min-h-screen flex flex-col">
              {/* Mobile top bar with hamburger */}
              <MobileNav />

              {/* Page content */}
              <div className="flex-1">{children}</div>

              {/* Footer */}
              <Footer />
            </div>

            {/* Global overlays */}
            <ChatWidget />
          </SmoothScroll>
        </Providers>
      </body>
    </html>
  );
}
