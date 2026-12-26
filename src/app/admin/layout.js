import {
  Geist,
  Geist_Mono,
  Plus_Jakarta_Sans,
} from "next/font/google";
import "../globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });
const plusJakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-fk", display: "swap" });

export const metadata = {
  title: "Admin — Emarvision",
  icons: { icon: "/assets/favicon/Vector.png" },
};

export default function AdminRootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${geist.variable} ${geistMono.variable} ${plusJakarta.variable}`}
    >
      <body className="bg-[#090710] text-white antialiased" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
