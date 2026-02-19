import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { cn } from "@acme/ui";
import { ThemeProvider } from "@acme/ui/theme";
import { Toaster } from "@acme/ui/toast";

import { env } from "~/env";
import { QueryProvider } from "~/providers/query-provider";

import "~/app/styles.css";

export const metadata: Metadata = {
  metadataBase: new URL(
    env.VERCEL_ENV === "production"
      ? "https://acme.app"
      : "http://localhost:3000",
  ),
  title: {
    default: "Posts App",
    template: "%s | Posts App",
  },
  description: "Simple posts app with username/password authentication.",
  openGraph: {
    title: "Posts App",
    description: "Simple posts app with username/password authentication.",
    url: "https://acme.app",
    siteName: "Posts App",
  },
  twitter: {
    card: "summary_large_image",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "white" },
    { media: "(prefers-color-scheme: dark)", color: "black" },
  ],
};

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
});
const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
});

export default function RootLayout(props: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={cn(
          "bg-background text-foreground min-h-screen font-sans antialiased",
          geistSans.variable,
          geistMono.variable,
        )}
      >
        <ThemeProvider>
          <QueryProvider>
            <header className="border-border/60 sticky top-0 z-50 border-b backdrop-blur-sm">
              <div className="container flex h-14 items-center">
                <a href="/" className="text-foreground text-sm font-semibold">
                  Posts App
                </a>
              </div>
            </header>
            {props.children}
          </QueryProvider>
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
