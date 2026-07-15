import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Notepad — Self-hosted Excalidraw",
  description: "Team whiteboard with cloud sync, sharing, and embed API",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full antialiased">{children}</body>
    </html>
  );
}
