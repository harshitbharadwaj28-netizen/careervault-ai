import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CareerVault AI — Dynamic JD-Tailored Resume Engine",
  description:
    "AI-Driven Modular Career Repository and Dynamic JD-Tailored Resume Engine with semantic ranking, zero-fabrication rewriting, and ATS PDF export.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
