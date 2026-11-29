import localFont from "next/font/local";

const anton = localFont({ src: "./fonts/anton.woff2", weight: "400", variable: "--font-anton" });
const instrument = localFont({
  src: "./fonts/instrument-serif-italic.woff2",
  weight: "400",
  style: "italic",
  variable: "--font-instrument",
});
const manrope = localFont({ src: "./fonts/manrope-variable.woff2", weight: "200 800", variable: "--font-manrope" });

export const fonts = `${anton.variable} ${instrument.variable} ${manrope.variable}`;
