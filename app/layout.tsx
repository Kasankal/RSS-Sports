import type { Metadata } from "next"
import { Barlow_Condensed, IBM_Plex_Mono, Source_Sans_3 } from "next/font/google"
import { Suspense } from "react"
import { Header } from "@/components/header"
import { SiteHeader } from "@/components/site-header"
import "./globals.css"

const barlow = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-barlow",
})

const source = Source_Sans_3({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-source",
})

const plex = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex",
})

export const metadata: Metadata = {
  title: {
    default: "RSS Sports",
    template: "%s · RSS Sports",
  },
  description: "Sports news, fixtures, and the Premier League table, updated through the day.",
}

export const instant = false

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${barlow.variable} ${source.variable} ${plex.variable} h-full antialiased`}>
      <body className="min-h-full">
        <Suspense fallback={<Header user={null} />}>
          <SiteHeader />
        </Suspense>
        {children}
        <footer className="mx-auto max-w-[1600px] px-4 py-8 text-sm text-muted">
          Stories via BBC Sport. Fixtures and the Premier League table via ESPN. Times shown in Nairobi.
        </footer>
      </body>
    </html>
  )
}
