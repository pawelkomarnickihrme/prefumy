import type { Metadata } from "next";
import { Cormorant_Garamond, Geist, Geist_Mono } from "next/font/google";
import { notFound } from "next/navigation";
import { SessionProvider } from "next-auth/react";
import { ThemeProvider } from "@/components/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { isLocale, LOCALES, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { LocaleProvider } from "@/lib/i18n/provider";

import "../globals.css";

const SITE_URL = "https://prefumy.com";

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

const HREFLANG_MAP: Record<Locale, string> = {
  pl: "pl-PL",
  en: "en",
  de: "de-DE",
};

const OG_LOCALE_MAP: Record<Locale, string> = {
  pl: "pl_PL",
  en: "en_US",
  de: "de_DE",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) {
    return {};
  }
  const dict = getDictionary(rawLocale);
  const alternates: Record<string, string> = {};
  for (const loc of LOCALES) {
    alternates[HREFLANG_MAP[loc]] = `/${loc}`;
  }
  alternates["x-default"] = "/";

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: dict.metadata.title,
      template: dict.metadata.titleTemplate,
    },
    description: dict.metadata.description,
    applicationName: "Prefumy",
    keywords: dict.metadata.keywords,
    authors: [{ name: "Prefumy" }],
    creator: "Prefumy",
    publisher: "Prefumy",
    formatDetection: {
      email: false,
      address: false,
      telephone: false,
    },
    alternates: {
      canonical: `/${rawLocale}`,
      languages: alternates,
    },
    openGraph: {
      type: "website",
      locale: OG_LOCALE_MAP[rawLocale],
      alternateLocale: LOCALES.filter((l) => l !== rawLocale).map(
        (l) => OG_LOCALE_MAP[l]
      ),
      url: `/${rawLocale}`,
      siteName: "Prefumy",
      title: dict.metadata.title,
      description: dict.metadata.ogDescription,
      images: [
        {
          url: "/preview.png",
          width: 1200,
          height: 630,
          alt: dict.metadata.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: dict.metadata.title,
      description: dict.metadata.ogDescription,
      images: ["/preview.png"],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    icons: {
      icon: "/favicon.ico",
    },
  };
}

export const viewport = {
  maximumScale: 1,
};

const geist = Geist({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-geist",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-geist-mono",
});

const serif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-serif",
});

// Restores the saved palette + mode before hydration so the page never
// flashes the default theme on reload. data-mode tracks next-themes'
// resolved theme (stored under the `theme` key).
const PALETTE_SCRIPT = `\
(function() {
  try {
    var html = document.documentElement;
    var palette = localStorage.getItem('perfumy-palette') || 'noir';
    html.setAttribute('data-palette', palette);
    var theme = localStorage.getItem('theme') || 'dark';
    var isDark =
      theme === 'dark' ||
      (theme === 'system' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches);
    html.setAttribute('data-mode', isDark ? 'dark' : 'light');
  } catch (e) {}
})();`;

const LIGHT_THEME_COLOR = "hsl(0 0% 100%)";
const DARK_THEME_COLOR = "hsl(240deg 10% 3.92%)";
const THEME_COLOR_SCRIPT = `\
(function() {
  var html = document.documentElement;
  var meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute('name', 'theme-color');
    document.head.appendChild(meta);
  }
  function updateThemeColor() {
    var isDark = html.classList.contains('dark');
    meta.setAttribute('content', isDark ? '${DARK_THEME_COLOR}' : '${LIGHT_THEME_COLOR}');
  }
  var observer = new MutationObserver(updateThemeColor);
  observer.observe(html, { attributes: true, attributeFilter: ['class'] });
  updateThemeColor();
})();`;

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) {
    notFound();
  }
  const dictionary = getDictionary(rawLocale);

  return (
    <html
      className={`${geist.variable} ${geistMono.variable} ${serif.variable}`}
      lang={rawLocale}
      suppressHydrationWarning
    >
      <head>
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: "Required"
          dangerouslySetInnerHTML={{
            __html: THEME_COLOR_SCRIPT,
          }}
        />
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: "Required"
          dangerouslySetInnerHTML={{
            __html: PALETTE_SCRIPT,
          }}
        />
      </head>
      <body className="antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          disableTransitionOnChange
          enableSystem
        >
          <SessionProvider
            basePath={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/auth`}
          >
            <LocaleProvider dictionary={dictionary} locale={rawLocale}>
              <TooltipProvider>{children}</TooltipProvider>
            </LocaleProvider>
          </SessionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
