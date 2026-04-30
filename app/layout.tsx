import type {Metadata} from 'next';
import './globals.css'; // Global styles
import { SocialProvider } from '@/providers/SocialProvider';
import { AuthProvider } from '@/providers/AuthProvider';

export const metadata: Metadata = {
  title: 'Invasão Estelar - Comando Central',
  description: 'Batalhas espaciais épicas e alianças em tempo real.',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="pt-br" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <AuthProvider>
          <SocialProvider>
            {children}
          </SocialProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
