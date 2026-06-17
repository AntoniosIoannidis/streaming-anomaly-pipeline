import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Streaming Anomaly Pipeline",
  description:
    "Real-time streaming data pipeline with feature engineering, online anomaly detection, data-quality monitoring, and a live observability dashboard.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
