import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { SmoothScrollProvider } from "@/components/providers/smooth-scroll-provider";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { CinematicReveal } from "@/components/layout/cinematic-reveal";
import { GradualBlur } from "@/components/react-bits/gradual-blur";
import { Toaster } from "sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://studiospace23.vercel.app"),
  title: {
    default: "StudioSpace — Creative Studio & Production Workspace Platform",
    template: "%s | StudioSpace",
  },
  description:
    "Book verified daylight lofts, film stages, soundproof podcast rooms, and music suites by the hour. Conflict-free scheduling engine engineered by Umaer Islam (umaerislam.com).",
  applicationName: "StudioSpace",
  authors: [{ name: "Umaer Islam", url: "https://umaerislam.com" }],
  creator: "Umaer Islam",
  publisher: "Umaer Islam",
  keywords: [
    "creative studio rental",
    "photo studio brooklyn",
    "daylight loft rental",
    "film soundstage rental nyc",
    "video podcast studio rental",
    "music recording suite",
    "pottery workshop space",
    "hourly studio booking",
    "conflict-free scheduling",
    "Umaer Islam",
    "umaerislam.com",
    "production workspace sharing",
    "BetterAuth Next.js",
  ],
  alternates: {
    canonical: "https://studiospace23.vercel.app",
  },
  openGraph: {
    title: "StudioSpace — Creative Studio & Production Workspace Platform",
    description:
      "Find and book verified daylight photo lofts, film soundstages, and music suites by the hour with conflict-free scheduling.",
    url: "https://studiospace23.vercel.app",
    siteName: "StudioSpace",
    images: [
      {
        url: "/studiospace-logo.png",
        width: 960,
        height: 240,
        alt: "StudioSpace - Creative Studio Platform by Umaer Islam",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "StudioSpace — Creative Studio & Production Workspace Platform",
    description:
      "Book verified daylight lofts, cinema soundstages, and music suites by the hour. Developed by Umaer Islam.",
    images: ["/studiospace-logo.png"],
    creator: "@umaer_islam",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://studiospace23.vercel.app/#website",
      "url": "https://studiospace23.vercel.app",
      "name": "StudioSpace",
      "description":
        "Peer-to-peer marketplace for creative studios, daylight lofts, film soundstages, podcast lounges, and music suites.",
      "publisher": {
        "@id": "https://umaerislam.com/#person",
      },
      "inLanguage": "en-US",
    },
    {
      "@type": "Person",
      "@id": "https://umaerislam.com/#person",
      "name": "Umaer Islam",
      "url": "https://umaerislam.com",
      "image": "https://umaerislam.com/umaer-islam.jpg",
      "jobTitle": "Lead Full-Stack Software Engineer & UI/UX Specialist",
      "sameAs": [
        "https://github.com/umaer-islam",
        "https://umaerislam.com",
      ],
    },
    {
      "@type": "WebApplication",
      "@id": "https://studiospace23.vercel.app/#webapp",
      "name": "StudioSpace",
      "url": "https://studiospace23.vercel.app",
      "applicationCategory": "BusinessApplication, MediaProductionApplication",
      "operatingSystem": "All",
      "browserRequirements": "Requires JavaScript. Requires HTML5.",
      "author": {
        "@id": "https://umaerislam.com/#person",
      },
      "creator": {
        "@id": "https://umaerislam.com/#person",
      },
      "offers": {
        "@type": "AggregateOffer",
        "priceCurrency": "USD",
        "lowPrice": "40",
        "highPrice": "250",
      },
    },
    {
      "@type": "FAQPage",
      "@id": "https://studiospace23.vercel.app/#faq",
      "mainEntity": [
        {
          "@type": "Question",
          "name": "What is StudioSpace?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text":
              "StudioSpace is a peer-to-peer workspace rental platform that connects photographers, filmmakers, podcasters, and musicians with verified creative studios by the hour.",
          },
        },
        {
          "@type": "Question",
          "name": "Who developed StudioSpace?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text":
              "StudioSpace was architected and built by Umaer Islam, a full-stack engineer and UI/UX designer. View portfolio and projects at https://umaerislam.com.",
          },
        },
        {
          "@type": "Question",
          "name": "How does StudioSpace prevent double-bookings?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text":
              "StudioSpace implements an atomic scheduling mutex algorithm on the backend that validates StartA < EndB and EndA > StartB against all confirmed reservations on the requested date, rejecting conflicting slots with HTTP 409 Conflict.",
          },
        },
        {
          "@type": "Question",
          "name": "What studio types are available on StudioSpace?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text":
              "Available studio categories include Photo Studios (daylight lofts, cyc walls), Film Stages (soundstages, black boxes), Podcast Lounges (broadcast multi-cam rooms), Music Suites (analog tracking, Atmos rooms), and Art Workshops (pottery/ceramics).",
          },
        },
      ],
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable}`}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="flex min-h-screen flex-col antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
        >
          <SmoothScrollProvider>
            <CinematicReveal />
            <SiteHeader />
            <main className="flex-1 pt-24 sm:pt-28">{children}</main>
            {/* Bottom Progressive Glassmorphic Blur Ramp across the bottom of the viewport */}
            <GradualBlur
              target="page"
              position="bottom"
              height="10rem"
              strength={2.5}
              layers={6}
              curve="bezier"
              zIndex={30}
              hideInFooter={true}
            />
            <SiteFooter />
            <Toaster
              position="top-right"
              richColors
              closeButton
              toastOptions={{
                classNames: {
                  toast: "rounded-2xl border border-border bg-surface text-foreground shadow-2xl backdrop-blur-xl font-sans text-xs sm:text-sm",
                  description: "text-muted text-xs font-normal",
                  actionButton: "rounded-full bg-foreground text-background font-bold text-xs px-3 py-1.5",
                  cancelButton: "rounded-full bg-surface-secondary text-foreground text-xs px-3 py-1.5",
                },
              }}
            />
          </SmoothScrollProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
