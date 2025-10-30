import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AI Payroll Demo',
  description:
    'Sample payroll management portal powered by Next.js 16, Hono, and Drizzle ORM.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-slate-100 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
