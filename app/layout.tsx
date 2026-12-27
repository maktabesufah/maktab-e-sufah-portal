import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Noto_Nastaliq_Urdu } from "next/font/google";
import "./globals.css";

const sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });
const urdu = Noto_Nastaliq_Urdu({ subsets: ["arabic"], variable: "--font-nastaliq", preload: false });

export const metadata: Metadata = { title: "Maktab-e-Sufah", icons: { icon: "/logo.png" } };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${sans.variable} ${urdu.variable}`}><body className="flex min-h-dvh flex-col font-sans antialiased">{children}
    <footer className="relative z-10 bg-primary px-4 py-5 text-center text-base text-white">
      Developed by: <a href="https://instagram.com/browncoconutofficial" target="_blank" rel="noreferrer" className="font-semibold text-accent underline">browncoconutofficial</a> X <a href="https://instagram.com/visual.breeze.co" target="_blank" rel="noreferrer" className="font-semibold text-accent underline">visual.breeze.co</a>
    </footer></body></html>;
}
