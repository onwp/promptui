import type { Metadata } from 'next'
import { Inter, JetBrains_Mono } from 'next/font/google'
import { Providers } from '@/components/providers'
import './globals.css'

const inter = Inter({
  variable: '--font-sans',
  subsets: ['latin'],
})

const jetbrainsMono = JetBrains_Mono({
  variable: '--font-mono',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://promptui.com'),
  title: {
    default: 'PromptUI - AI Prompts for Mobile UI Recreation',
    template: '%s | PromptUI',
  },
  description:
    'Browse mobile app UI designs and get AI-generated prompts to recreate them with v0, Claude, Cursor, React Native, and Swift.',
  keywords: [
    'UI design',
    'mobile UI',
    'AI prompts',
    'React Native',
    'Swift',
    'v0',
    'Claude',
    'Cursor',
    'UI inspiration',
  ],
  openGraph: {
    title: 'PromptUI - AI Prompts for Mobile UI Recreation',
    description:
      'Browse mobile app UI designs and get AI-generated prompts to recreate them.',
    type: 'website',
    siteName: 'PromptUI',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} ${jetbrainsMono.variable} font-sans antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
