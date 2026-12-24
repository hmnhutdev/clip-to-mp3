import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin", "vietnamese"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin", "vietnamese"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#E8E6DF",
  colorScheme: "light",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://mp3.davintek.com"),
  title: {
    default: "ClipToMp3 — Open-Source Video to MP3 Studio",
    template: "%s",
  },
  description:
    "Tách âm thanh MP3 320kbps & WAV Lossless từ Video ngay trên trình duyệt. 100% mã nguồn mở, xử lý tại máy bằng FFmpeg WebAssembly, không upload lên server.",
  applicationName: "ClipToMp3 Studio",
  manifest: "/manifest.json",
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
  openGraph: {
    type: "website",
    locale: "vi_VN",
    url: "https://mp3.davintek.com",
    siteName: "ClipToMp3 Studio",
    title: "ClipToMp3 — Open-Source Video to MP3 Studio",
    description:
      "Tách âm thanh chất lượng phòng thu từ Video ngay trên trình duyệt. 100% miễn phí, mã nguồn mở và xử lý hoàn toàn tại máy.",
  },
  twitter: {
    card: "summary_large_image",
    title: "ClipToMp3 — Open-Source Video to MP3 Studio",
    description:
      "Tách MP3 320kbps & WAV Lossless từ Video trực tiếp trên trình duyệt — không upload server.",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "ClipToMp3",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen flex flex-col bg-chassis text-text-main antialiased selection:bg-primary/20 selection:text-text-main">
        {children}
      </body>
    </html>
  );
}
