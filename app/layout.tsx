import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Sidebar } from "@/components/Sidebar";
import { getCurrentUser } from "@/lib/currentUser";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Lead Analysis Dashboard",
  description: "Software Finder DG lead analysis dashboard",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const user = await getCurrentUser();

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F7F9F5] text-[#072929]">
        {user ? (
          <div className="flex min-h-screen">
            <Sidebar user={{ name: user.name, email: user.email }} />
            <main className="flex-1 min-w-0">{children}</main>
          </div>
        ) : (
          children
        )}
      </body>
    </html>
  );
}
