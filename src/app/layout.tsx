import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "1099Tax — Freelancer Quarterly Tax Estimator",
  description: "Stop guessing. Know exactly how much to save for taxes every quarter. 50-state tax calculator built for freelancers, contractors, and self-employed professionals.",
  openGraph: {
    title: "1099Tax — Know Your Quarterly Taxes",
    description: "The free tax calculator that tells freelancers exactly what they owe — before the IRS does.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="bg-zinc-950 text-zinc-100 antialiased font-sans">
        {children}
      </body>
    </html>
  );
}
