import type { Metadata } from "next";
import {
  DM_Sans, Fredoka, Inter, Nunito, Playfair_Display, Poppins, Quicksand, Righteous, Shrikhand,
} from "next/font/google";
import "./globals.css";

// Every font option is declared here; the browser only downloads the ones the chosen style uses.
const inter = Inter({ subsets: ["latin"], variable: "--ff-inter" });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--ff-playfair", style: ["normal", "italic"] });
const poppins = Poppins({ subsets: ["latin"], variable: "--ff-poppins", weight: ["400", "500", "600"], preload: false });
const nunito = Nunito({ subsets: ["latin"], variable: "--ff-nunito", preload: false });
const fredoka = Fredoka({ subsets: ["latin"], variable: "--ff-fredoka", preload: false });
const quicksand = Quicksand({ subsets: ["latin"], variable: "--ff-quicksand", preload: false });
const shrikhand = Shrikhand({ subsets: ["latin"], variable: "--ff-shrikhand", weight: "400", preload: false });
const righteous = Righteous({ subsets: ["latin"], variable: "--ff-righteous", weight: "400", preload: false });
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--ff-dmsans", preload: false });

const fontVars = [inter, playfair, poppins, nunito, fredoka, quicksand, shrikhand, righteous, dmSans].map((f) => f.variable).join(" ");

export const metadata: Metadata = {
  title: "Life Planner & Tracker",
  description: "Plan your days. Track your progress. Build the life you want.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVars} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
