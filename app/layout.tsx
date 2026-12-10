import type { Metadata, Viewport } from "next";
import { Montserrat } from "next/font/google";
import "./globals.css";

const montserrat = Montserrat({
  variable: "--font-brand",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Uluwatu Surf & Yoga Retreats | Bali",
  description:
    "Eight-day surf and yoga retreats in Uluwatu, Bali. Daily yoga with Captain Bingo, surf coaching, sauna, ice bath and private rooms. Two to six guests.",
};

export const viewport: Viewport = { themeColor: "#113354" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={montserrat.variable}>
      <body>{children}</body>
    </html>
  );
}
