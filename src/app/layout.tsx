import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FindNet.ai — AI Lost & Found Amplifier",
  description: "AI-powered crowd-sourced item recovery network. Report lost items, find matches, reunite belongings.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
