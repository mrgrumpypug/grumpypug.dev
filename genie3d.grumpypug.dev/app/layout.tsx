import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Genie3D — Local 3D creation",
  description: "Create and refine 3D models on your own computer, starting with a photo or a prompt. Request priority access to the Genie3D Preview.",
  robots: { index: false, follow: false },
  icons: { icon: "/favicon.svg" }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
