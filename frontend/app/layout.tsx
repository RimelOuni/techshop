import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { ShopProvider } from '@/components/shop-provider'
import './globals.css'

const geistSans = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

export const metadata: Metadata = {
  title: 'TechShop — Le bon outil, le bon rythme',
  description: 'Une sélection soignée d’ordinateurs, tablettes et accessoires pour travailler, créer et vivre le numérique en toute simplicité.',
  applicationName: 'TechShop',
  openGraph: {
    title: 'TechShop — Le bon outil, le bon rythme',
    description: 'Des équipements soigneusement sélectionnés pour votre quotidien numérique.',
    locale: 'fr_FR',
    type: 'website',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#f6f7f9',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className="bg-background">
      <body className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased`}>
        <ShopProvider>{children}</ShopProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
