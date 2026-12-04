import type { Metadata } from 'next'
import localFont from 'next/font/local'
import { GeistMono } from 'geist/font/mono'
import '@/styles/globals.scss'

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
    <html lang="en" className={`${inter.variable} ${GeistMono.variable}`}>
      <body>{children}</body>
    </html>
  )
}
