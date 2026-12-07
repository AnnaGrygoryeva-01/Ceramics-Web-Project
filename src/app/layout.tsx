import type { Metadata } from 'next'
import Link from 'next/link'
import Header from '@/components/Header'
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, sharedOpenGraph } from '@/lib/site'
import { applyThemeScript } from '@/lib/theme'
import './globals.sass'

// Shared previews (WhatsApp, Instagram, iMessage...) take their picture from the
// nearest opengraph-image file: the site's own here, or a collection's or
// product's. metadataBase turns those into the full links the apps need.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`
  },
  description: SITE_DESCRIPTION,
  openGraph: { ...sharedOpenGraph, title: SITE_NAME, description: SITE_DESCRIPTION },
  twitter: { card: 'summary_large_image' }
}

export default function RootLayout ({ children }: LayoutProps<'/'>) {
  return (
    <html lang='en' data-theme='day' suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: applyThemeScript }} />
      </head>
      <body>
        <Header />
        <main>{children}</main>
        <footer>
          <p>
            &copy; 2026 Anna Grygoryeva &middot; <Link href='/privacy'>Privacy</Link>
          </p>
        </footer>
      </body>
    </html>
  )
}
