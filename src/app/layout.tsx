import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Futuristic Point Cloud Viewer',
  description: 'A holographic point cloud visualization built with Next.js and Three.js',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">{children}</body>
    </html>
  );
}
