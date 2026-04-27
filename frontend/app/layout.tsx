import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import "./globals.css";
import ClientLayoutOptions from "./ClientLayoutOptions";
import { CartProvider } from "@/context/CartContext";

const montserrat = Montserrat({
  subsets: ["latin"],
  variable: "--font-montserrat",
  weight: ["300", "400", "500", "600", "700"],
});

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
      <body className={`${montserrat.variable} font-sans antialiased bg-white text-black`}>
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