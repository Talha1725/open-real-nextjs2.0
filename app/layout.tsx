import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/auth/auth-provider";
import { TenantProvider } from "@/components/tenant/tenant-provider";
import { ToastProvider } from "@/components/ui/toast";
import { NotificationProvider } from "@/components/dashboard/notification-provider";
import HeroProvider from "@/HeroProvider";
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "OpenReal",
    template: "%s | OpenReal",
  },
  description: "OpenReal — Professional trading intelligence platform",
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <TenantProvider>
          <ToastProvider>
            <HeroProvider>
            <AuthProvider>
              <NotificationProvider>
                {children}
              </NotificationProvider>
            </AuthProvider>
            </HeroProvider>
          </ToastProvider>
        </TenantProvider>
      </body>
    </html>
  );
}
