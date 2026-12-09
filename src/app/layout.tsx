import type { Metadata } from 'next'
import localFont from 'next/font/local'
import Script from 'next/script'
import { GeistMono } from 'geist/font/mono'
import '@/styles/globals.scss'
import { THEME_INIT_SCRIPT } from '@/components/layout/Menu/theme'

// Self-hosted: no build-time request to Google Fonts
const inter = localFont({
  src: '../fonts/InterVariable-latin.woff2',
  variable: '--font-sans',
  weight: '100 900',
  display: 'swap',
})

export const metadata: Metadata = {
  title: { default: 'Linda Bengtsson', template: '%s — Linda Bengtsson' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // data-theme is set by the inline script before React hydrates
    <html lang="en" className={`${inter.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <body>
        {/* beforeInteractive: inlined into <head>, runs before the first paint */}
        <Script id="theme-init" strategy="beforeInteractive">
          {THEME_INIT_SCRIPT}
        </Script>
        {children}
      </body>
    </html>
  )
}
