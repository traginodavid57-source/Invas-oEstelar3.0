import type {Metadata} from 'next';
import './globals.css'; // Global styles
import { SocialProvider } from '@/providers/SocialProvider';

export const metadata: Metadata = {
  title: 'Invasão Estelar - Comando Central',
  description: 'Batalhas espaciais épicas e alianças em tempo real.',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="pt-br" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <SocialProvider>
          {children}
        </SocialProvider>
      </body>
    </html>
  );
}
