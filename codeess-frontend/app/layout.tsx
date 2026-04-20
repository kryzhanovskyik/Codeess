import type { Metadata, Viewport } from "next";
import '@/styles/globals.css'

export const metadata: Metadata = {
  title: "Codeess — Visual Python Programming",
  description: "Build Python programs visually with blocks — no code required. Create variables, loops, functions, and classes with drag-and-drop blocks.",
  icons: {
    icon: "/assets/favicons/favicon.ico",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
