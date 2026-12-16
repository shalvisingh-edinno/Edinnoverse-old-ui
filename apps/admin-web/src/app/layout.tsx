import type { Metadata } from 'next';
import { Montserrat, Source_Sans_3 } from 'next/font/google';
import { Providers } from './providers';
// @ts-ignore: no type declarations for CSS side-effect import
import './globals.css';

/** Same as auth-web login / register / homepage */
const sourceSans = Source_Sans_3({
  subsets: ['latin'],
  variable: '--font-sa-body',
  display: 'swap',
});

const montserrat = Montserrat({
  subsets: ['latin'],
  variable: '--font-sa-display',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Edinnoverse School Admin',
  description: 'School Admin Platform for Edinnoverse — enrolment, learning ops, and achievement.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sourceSans.variable} ${montserrat.variable}`}>
      <body className={`${sourceSans.className} antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
