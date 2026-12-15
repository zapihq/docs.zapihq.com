import { JetBrains_Mono, Outfit } from "next/font/google";

import "./prototype.css";
import "./variant-b.css";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-ds-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-ds-mono",
  display: "swap",
});

export default function PrototypeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={`${outfit.variable} ${jetbrainsMono.variable} ds-root`}>
      {children}
    </div>
  );
}
