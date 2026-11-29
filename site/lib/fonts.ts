import { Anton, Instrument_Serif, Manrope } from "next/font/google";

const anton = Anton({ weight: "400", subsets: ["latin"], variable: "--font-anton" });
// Sólo la cursiva: la serif siempre va en cursiva (.serif y las demás), y cada estilo es un archivo más que se
// precarga en el <head>.
const instrument = Instrument_Serif({
  weight: "400",
  style: "italic",
  subsets: ["latin"],
  variable: "--font-instrument",
});
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });
export const fonts = `${anton.variable} ${instrument.variable} ${manrope.variable}`;
