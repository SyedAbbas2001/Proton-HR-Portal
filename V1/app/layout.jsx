import { Inter } from "next/font/google";
import NextTopLoader from "nextjs-toploader";
import "./globals.css";

// Creates the CSS variable --font-inter (used on body in globals.css)
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata = { title: "Proton Effect HR Portal" };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        {/* Thin progress bar at the top of the screen on every page change */}
        <NextTopLoader color="#de4528" height={3} showSpinner={false} crawlSpeed={150} shadow="0 0 10px #de4528, 0 0 5px #de4528" />
        {children}
      </body>
    </html>
  );
}
