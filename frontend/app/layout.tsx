import "./globals.css";
import type { Metadata } from "next";
import { AuthProvider } from "@/lib/auth-context";

export const metadata: Metadata = {
  title: "WoundTrack Edge — Clinical Wound-Image Assessment Prototype",
  description:
    "Research-prototype workflow for standardized wound-image capture, segmentation review, and longitudinal area tracking.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F6F2E9] text-[#30241F] antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
