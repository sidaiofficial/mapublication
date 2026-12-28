import Script from 'next/script';
import { Playfair_Display, Poppins, Noto_Serif_Devanagari } from 'next/font/google';
import { Providers } from './providers';
import './globals.css';

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-playfair',
  display: 'swap',
});

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-poppins',
  display: 'swap',
});

const devanagari = Noto_Serif_Devanagari({
  subsets: ['devanagari'],
  weight: ['500', '700'],
  variable: '--font-devanagari',
  display: 'swap',
});

export const metadata = {
  title: 'Maa Akshara Publications — Peer-Reviewed Journals & Academic Publishing',
  description:
    'Maa Akshara Group of Publications — Explore peer-reviewed research journals, read free index previews, and unlock complete editions in our secure online reader.',
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${playfair.variable} ${poppins.variable} ${devanagari.variable}`}
      suppressHydrationWarning
    >
      <body className="bg-paper text-[#14213d] dark:bg-[#0a1224] dark:text-[#eef1f8] antialiased">
        <Providers>{children}</Providers>
        <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      </body>
    </html>
  );
}
