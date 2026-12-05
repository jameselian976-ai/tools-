import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Seedance Studio — AI Video Creation",
  description: "Create cinematic AI videos with Seedance 2.5."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}