import "primereact/resources/themes/lara-dark-blue/theme.css";
import "primereact/resources/primereact.min.css";
import "primeicons/primeicons.css";
import "primeflex/primeflex.css";
import "./index.scss";
import "./theme.scss";
import type { Metadata } from "next";
import { Urbanist } from "next/font/google";
import "./globals.css";
import CustomProvider from "./CustomProvider";

// ✅ OPTIMIZADO: Reducido de 4 fuentes a 1 fuente principal (Urbanist)
// Inter, Poppins y Geist_Mono se eliminaron porque:
// - Urbanist es la fuente principal usada en toda la aplicación (index.scss)
// - Las otras fuentes no se usan activamente en el código
// - Esto reduce el bundle size y mejora el tiempo de carga de fuentes
const urbanist = Urbanist({
  variable: "--font-urbanist",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
  preload: true, // Pre-cargar la fuente para mejor FCP
});

export const metadata: Metadata = {
  title: "TotalApp",
  description:
    "Realiza tus pagos de impuestos departamentales y municipales facil y rapido",
  other: {
    google: "notranslate",
    "http-equiv-content-language": "en",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" translate="no">
      <head>
        <link
          rel="icon"
          type="image/svg+xml"
          href="/imgs/iconografia-total.svg"
        />
      </head>
      <body className={`${urbanist.variable} ${urbanist.className} notranslate`}>
        <CustomProvider>
          <main>{children}</main>
        </CustomProvider>
      </body>
    </html>
  );
}
