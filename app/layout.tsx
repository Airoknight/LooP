import type { Metadata } from "next";
import { AuthProvider } from "./contexts/AuthContext";
import FAB from "@/components/FAB";
import "./globals.css";

export const metadata: Metadata = {
  title: "Loop — College Knowledge Network",
  description: "Discover, Collaborate, and Build with your college community.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=Inter:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200"
          rel="stylesheet"
        />
      </head>
      <body>
        <AuthProvider>
          {children}
          <FAB />
        </AuthProvider>
      </body>
    </html>
  );
}
