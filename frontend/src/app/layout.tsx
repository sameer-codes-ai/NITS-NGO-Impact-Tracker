import type { Metadata } from 'next';
import './globals.css';
import SiteChrome from '@/components/SiteChrome';

export const metadata: Metadata = {
  title: 'ImpactTrack — NGO Donation & Fund Transparency Platform',
  description: 'Donate → Allocate → Track → See Impact. Choose exactly where your money goes and see verified expenditure evidence.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="scroll-smooth">
      <body className="bg-background text-foreground min-h-screen flex flex-col antialiased selection:bg-citrus selection:text-foreground">
        <SiteChrome>{children}</SiteChrome>
      </body>
    </html>
  );
}
