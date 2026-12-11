import { Inter, Instrument_Serif } from "next/font/google";

/**
 * The site type.
 *
 * Inter for everything, with Instrument Serif reserved for the single italic
 * accent used on the landing page. There is one instance of each font for the
 * whole site, so the landing page, the public pages, the sign-in pages and
 * the dashboards all render in the same type.
 *
 * The variable names are the ones the theme files read. `--font-landing` and
 * `--font-landing-serif` are kept as aliases so the landing markup does not
 * need to know which scope it is in.
 */
export const studioSans = Inter({
  variable: "--font-studio-sans",
  subsets: ["latin"],
  display: "swap",
});

export const studioSerif = Instrument_Serif({
  variable: "--font-studio-serif",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

/** The font classes to put on a page wrapper. */
export const siteFontClasses = `${studioSans.variable} ${studioSerif.variable}`;
