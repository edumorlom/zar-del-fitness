// Primero los estilos del sitio (colores, tipografías, botones, animaciones) y después los del portal.
import "@/app/globals.css";
import "./portal.css";
import { ClerkProvider } from "@clerk/nextjs";
import { esUY } from "@clerk/localizations";
import { ui } from "@clerk/ui";
import type { Metadata, Viewport } from "next";
import { IconSprite } from "@/components/Icon";
import { fonts } from "@/lib/fonts";
import { portalUrl, siteUrl } from "@/lib/site-address";
import { locales, pick } from "@/lib/i18n";
import { DiguiChat } from "~/components/DiguiChat";
import { getLang } from "~/lib/lang";

export const generateMetadata = async (): Promise<Metadata> => ({
  metadataBase: new URL(portalUrl),
  title: { default: `${pick(await getLang())("Mi progreso", "My progress")} | Zar del Fitness`, template: "%s | Zar del Fitness" },
  // Privado: que los buscadores no lo indexen. Sólo /portal/ingresar, la entrada, se indexa (y está en el sitemap del sitio).
  robots: { index: false, follow: false },
  // Los mismos íconos que el sitio. app/favicon.ico ya lo agrega Next.js; icon.svg, icon1.png y apple-icon.tsx son
  // del layout del sitio, y se sirven desde ahí.
  icons: {
    icon: [
      { url: `${siteUrl}/icon.svg`, sizes: "any", type: "image/svg+xml" },
      { url: `${siteUrl}/icon1.png`, sizes: "192x192", type: "image/png" },
    ],
    apple: { url: `${siteUrl}/apple-icon`, sizes: "180x180", type: "image/png" },
  },
});

export const viewport: Viewport = { themeColor: "#10100f", colorScheme: "dark" };

// El ingreso de Clerk con los colores y los botones del sitio (app/globals.css), dentro del panel de /ingresar.
const appearance = {
  layout: { animations: false },
  variables: {
    colorPrimary: "var(--gold-light)",
    colorPrimaryForeground: "var(--black)",
    colorBackground: "var(--ink)",
    colorForeground: "var(--white)",
    colorMutedForeground: "var(--muted)",
    colorNeutral: "var(--silver)",
    colorInput: "var(--ink-2)",
    colorInputForeground: "var(--white)",
    colorBorder: "var(--control-edge)",
    colorRing: "var(--gold-light)",
    colorDanger: "var(--danger)",
    fontFamily: "var(--font-sans)",
    borderRadius: "var(--control-radius)",
  },
  elements: {
    rootBox: { width: "100%" },
    cardBox: { width: "100%", maxWidth: "100%", boxShadow: "none", border: "none", background: "transparent" },
    card: { width: "100%", maxWidth: "100%", boxShadow: "none", border: "none", background: "transparent", padding: 0 },
    header: { display: "none" },
    footer: { background: "transparent" },
    formButtonPrimary: {
      minHeight: "var(--control-h)", background: "var(--gold-light)", color: "var(--black)",
      borderRadius: "var(--control-radius)", fontWeight: 700, boxShadow: "none",
    },
    socialButtonsBlockButton: { minHeight: "var(--control-h)", border: "1px solid var(--control-edge)", borderRadius: "var(--control-radius)" },
    formFieldInput: { minHeight: "48px", fontSize: "1rem", borderColor: "var(--control-edge)" },
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <html lang={locales[lang].html} className={fonts}>
      <body>
        {/* esUY: castellano rioplatense (con vos), lo más cercano a Argentina que trae Clerk; en inglés, el suyo (enUS) */}
        {/* ui: la versión del formulario de Clerk queda fija con la del portal (sus estilos no se rompen solos) */}
        <ClerkProvider ui={ui} appearance={appearance} localization={lang === "es" ? esUY : undefined} signInUrl="/portal/ingresar" signUpUrl="/portal/ingresar">
          <IconSprite />
          <a className="skip-link" href="#main">
            {pick(lang)("Ir al contenido", "Skip to content")}
          </a>
          {children}
        </ClerkProvider>
        <DiguiChat />
      </body>
    </html>
  );
}
