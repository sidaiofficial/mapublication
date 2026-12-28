import Script from 'next/script';
import { Providers } from './providers';
import './globals.css';

export const metadata = {
  title: 'Maa Akshara Publications — Peer-Reviewed Journals & Academic Publishing',
  description:
    'Maa Akshara Group of Publications — Explore peer-reviewed research journals, read free index previews, and unlock complete editions in our secure online reader.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Serif+Devanagari:wght@500;700&family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,500&family=Poppins:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-paper text-[#14213d] dark:bg-[#0a1224] dark:text-[#eef1f8] antialiased">
        <Providers>{children}</Providers>
        <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      </body>
    </html>
  );
}
