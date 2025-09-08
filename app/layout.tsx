// app/layout.tsx
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Product Manager",
    template: "%s • Product Manager",
  },
  description: "Next.js + Prisma + PostgreSQL demo app",
  icons: { icon: "/favicon.ico" },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const year = new Date().getFullYear();

  return (
    <html lang="th">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-gray-50 text-gray-900`}
      >
        <header className="sticky top-0 z-40 border-b bg-white/80 backdrop-blur">
          <nav className="mx-auto max-w-6xl h-14 px-4 flex items-center gap-3">
            <Link href="/" className="font-semibold tracking-tight">
              🏷️ Product Manager
            </Link>
            <div className="ml-auto flex items-center gap-1">
              <Link
                href="/products"
                className="px-3 py-1.5 rounded hover:bg-gray-100"
              >
                Products
              </Link>
              <Link
                href="/products/new"
                className="px-3 py-1.5 rounded hover:bg-gray-100"
              >
                Add Product
              </Link>
              <Link
                href="/categories/new"
                className="px-3 py-1.5 rounded hover:bg-gray-100"
              >
                Add Category
              </Link>
            </div>
          </nav>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>

        <footer className="mt-10 border-t">
          <div className="mx-auto max-w-6xl px-4 py-6 text-sm text-gray-500">
            © {year} Product Manager
          </div>
        </footer>
      </body>
    </html>
  );
}
