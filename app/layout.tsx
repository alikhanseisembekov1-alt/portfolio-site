import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Alikhan Seisembekov | Nanotechnology and materials",
  description:
    "Alikhan Seisembekov, nanotechnology and materials engineer. MEng, University of Toronto.",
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
