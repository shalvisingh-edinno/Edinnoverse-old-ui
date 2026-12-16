import type { Metadata } from 'next';
import { Montserrat, Source_Sans_3 } from 'next/font/google';
import './globals.css';
import { ChatbotRoot } from '@edinnoverse/ui/chatbot';
import { Providers } from './providers';

const sourceSans = Source_Sans_3({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const montserrat = Montserrat({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Edinnoverse — Smart STEM Learning Universe',
  description:
    'A playful STEM universe where students learn, build, code, and create through DIY projects, coding, and simulations.',
  icons: {
    icon: [{ url: '/brand/edinno-favicon.png', type: 'image/png' }],
    shortcut: '/brand/edinno-favicon.png',
    apple: '/brand/edinno-favicon.png',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sourceSans.variable} ${montserrat.variable}`}>
      <body className="antialiased">
        <Providers>
          {children}
          <ChatbotRoot />
        </Providers>
      </body>
    </html>
  );
}
