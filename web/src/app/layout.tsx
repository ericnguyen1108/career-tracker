import type { Metadata } from 'next'
import { Geist, IBM_Plex_Mono, Syne } from 'next/font/google'
import './globals.css'

const geist = Geist({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-geist',
  weight: ['400', '500', '600', '700'],
})

const plex = IBM_Plex_Mono({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-plex-mono',
  weight: ['300', '400', '500', '600', '700'],
})

const syne = Syne({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-syne',
  weight: ['600', '700', '800'],
})

export const metadata: Metadata = {
  title: 'ATLAS // CAREER OPS',
  description: 'Private intelligence terminal — career operations.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${geist.variable} ${plex.variable} ${syne.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  )
}
