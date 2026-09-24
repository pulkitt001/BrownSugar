import type { Metadata } from "next";
import "./globals.css";
import ClientLayoutOptions from "./ClientLayoutOptions";
import { CartProvider } from "@/context/CartContext";
import { GoogleTagManagerNoscript, GoogleTagManagerScript } from "@/components/GoogleTagManager";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: "Brownsugar",
  description: "Advanced skincare kits expertly crafted for Indian skin.",
};

// 🔹 MUST BE "export default function"
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="scroll-smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <GoogleTagManagerScript />
      </head>
      <body className="font-sans antialiased bg-white text-black">
        <GoogleTagManagerNoscript />
        {/* 🔹 WRAP EVERYTHING IN THE PROVIDER */}
        <CartProvider>
          <ClientLayoutOptions>
            {children}
          </ClientLayoutOptions>
        </CartProvider>
      </body>
    </html>
  );
}