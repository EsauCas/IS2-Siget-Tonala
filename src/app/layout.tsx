import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Semáforo PL',
    template: '%s | Semáforo PL',
  },
  description: 'Sistema interno de seguimiento de trámites de la Dirección de Padrón y Licencias de Tonalá.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-MX">
      <body>{children}</body>
    </html>
  );
}
