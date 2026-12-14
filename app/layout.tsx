import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SNS Media Downloader",
  description: "Download media from Instagram, X, and Pinterest.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ko"><body>{children}</body></html>;
}
