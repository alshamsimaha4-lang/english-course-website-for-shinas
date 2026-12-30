import "@fontsource-variable/lexend/index.css";
import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Level One English", template: "%s | Level One English" },
  description: "Level One English Preparatory Programme, Shinas Vocational College",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
