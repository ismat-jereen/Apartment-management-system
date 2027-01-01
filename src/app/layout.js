// src/app/layout.js
// The root layout: the <html> and <body> tags that wrap EVERY page.

import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata = {
  title: "Apartment Management System",
  description: "Manage flats, residents, bills and maintenance in one place",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}
