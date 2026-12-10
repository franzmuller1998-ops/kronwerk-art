import type { Metadata } from 'next'
import { GeistSans } from 'geist/font/sans'
import Navigation from '@/components/Navigation'
import PageTransition from '@/components/PageTransition'
import { currentUser } from '@/lib/auth'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? 'http://localhost:3000'),
  title: { default: 'KRONWERK Art', template: '%s · KRONWERK Art' },
  description: 'Платформа, где искусство соревнуется, получает признание и продаётся.',
  openGraph: { siteName: 'KRONWERK Art', locale: 'ru_RU', type: 'website' },
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser()
  return (
    // data-scroll-behavior: Next jumps to the top of the new route instantly instead of smooth-scrolling under the transition.
    <html lang="ru" className={GeistSans.variable} data-scroll-behavior="smooth">
      <body><Navigation signedIn={!!user} />{children}<PageTransition /></body>
    </html>
  )
}
