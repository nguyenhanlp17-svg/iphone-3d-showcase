import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin', 'vietnamese'],
  display: 'swap',
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: 'iPhone Archive — 3D Interactive Hardware Showcase',
  description:
    'Explore 47 commercial Apple iPhone models from iPhone 6 to iPhone 18 Pro Max and iPhone Duo in interactive 3D with teardown mode and 1:1 scale comparison.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0E0F12',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body className="font-sans antialiased overflow-hidden bg-[var(--stage-bg)] text-[var(--stage-fg)] selection:bg-[var(--stage-accent)] selection:text-[var(--stage-accent-fg)]">
        {children}
      </body>
    </html>
  );
}
