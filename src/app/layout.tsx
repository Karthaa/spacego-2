import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist_Mono, Schibsted_Grotesk } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { SpaceGoDataProvider } from "@/context/SpaceGoDataProvider";
import { ToastProvider } from "@/components/ui/Toast";
import { THEME_STORAGE_KEY } from "@/lib/theme-constants";
import { isTestSite, siteOrigin, siteUrl } from "@/lib/site";
import { jsonLdString, siteJsonLd } from "@/lib/seo/jsonld";
import { TestSiteBanner } from "@/components/navigation/TestSiteBanner";

// Text and interface: Schibsted Grotesk, a newspaper grotesk that stays
// readable at small sizes and has more character than the default UI fonts.
const textSans = Schibsted_Grotesk({
  variable: "--font-text-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Display: Bricolage Grotesque for headlines, listing titles and the big
// numbers (capacity, price). Its optical sizes keep it tight when large.
const displaySans = Bricolage_Grotesque({
  variable: "--font-display-sans",
  subsets: ["latin"],
  display: "swap",
});

const SITE_NAME = "SpaceGo";
const SITE_TITLE = "SpaceGo · Book desks, meeting rooms, halls and parking in Kochi";
const SITE_DESCRIPTION =
  "Find the right space. Search coworking desks, private offices, meeting rooms and studios, request a booking, and get confirmed by the host.";

// Icons and the default share image come from the app/favicon.ico,
// app/icon.svg, app/apple-icon.tsx and app/opengraph-image.tsx file
// conventions, so they are not repeated here.
export const metadata: Metadata = {
  metadataBase: siteUrl(),
  // The test site carries demo listings: keep it out of search engines.
  ...(isTestSite() ? { robots: { index: false, follow: false } } : {}),
  title: {
    template: "%s · SpaceGo",
    default: SITE_TITLE,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_US",
    url: "/",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafaf8" },
    { media: "(prefers-color-scheme: dark)", color: "#0f0e0d" },
  ],
};

// Runs before first paint so a stored theme choice never flashes. Without a
// stored choice the CSS follows prefers-color-scheme.
// Also marks the page as scripted (data-js), so image fade-in never hides photos without JavaScript.
const themeScript = `(function(){document.documentElement.setAttribute("data-js","");try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY
)});if(t==="light"||t==="dark"){document.documentElement.setAttribute("data-theme",t);}}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${textSans.variable} ${geistMono.variable} ${displaySans.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col bg-canvas text-ink selection:bg-accent selection:text-accent-ink">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:border focus:border-line-strong focus:bg-surface focus:px-4 focus:py-3 focus:text-sm focus:font-medium focus:text-ink focus:shadow-md"
        >
          Skip to content
        </a>
        {/* Organization and WebSite structured data; rendered outside the data providers so it is in the first HTML. */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(siteJsonLd(siteOrigin())) }} />
        <TestSiteBanner />
        <AuthProvider>
          <SpaceGoDataProvider>
            <ToastProvider>
              {children}
            </ToastProvider>
          </SpaceGoDataProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
