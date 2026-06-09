import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "会议室预约登记系统",
  description: "会议室日历预约、登记、取消和历史查询工作台",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
