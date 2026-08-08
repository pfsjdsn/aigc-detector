import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AIGC 检测 - AI生成内容检测与降AI率工具 | tools.nicklinus.com",
  description:
    "免费在线检测文本是否由AI生成，支持多引擎检测（本地规则+大模型），提供降AI率改写功能。适用于论文、文章、报告等场景的AI内容检测。",
  keywords: [
    "AIGC检测",
    "AI检测",
    "AI生成内容检测",
    "论文AI检测",
    "降AI率",
    "去AI痕迹",
    "AI写作检测",
    "ChatGPT检测",
  ],
  authors: [{ name: "NickLinus" }],
  openGraph: {
    title: "AIGC 检测 - AI生成内容检测与降AI率工具",
    description: "免费在线检测AI生成内容，支持多引擎检测与降AI率改写",
    type: "website",
    locale: "zh_CN",
    siteName: "AIGC检测工具",
  },
  twitter: {
    card: "summary_large_image",
    title: "AIGC 检测 - AI生成内容检测与降AI率工具",
    description: "免费在线检测AI生成内容，支持多引擎检测与降AI率改写",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  alternates: {
    canonical: "https://tools.nicklinus.com",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                var theme = localStorage.getItem('aigc-detector-theme');
                if (!theme) {
                  theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
                }
                if (theme === 'dark') document.documentElement.classList.add('dark');
              })();
            `,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
