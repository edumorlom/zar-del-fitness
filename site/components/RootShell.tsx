// Primero: los estilos de los componentes (.module.css) tienen que cargarse después, para poder pisar los globales.
import "@/app/globals.css";
import type { Metadata, Viewport } from "next";
import { fonts } from "@/lib/fonts";
import { Analytics } from "@/components/Analytics";
import { IconSprite } from "@/components/Icon";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { SiteSession } from "@/components/Session";
import { JsonLd } from "@/components/JsonLd";
import { scrollTopScript } from "@/lib/scroll";
import { siteUrl } from "@/lib/site-address";
import { business, content } from "@/lib/content";
import { locales, type Lang } from "@/lib/i18n";
import { siteGraph } from "@/lib/seo";
import { PublicChat } from "./PublicChat";

export const rootMetadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: business.name, template: `%s | ${business.name}` },
  applicationName: business.name,
  authors: [{ name: "Ronald Medina" }],
  creator: business.name,
  publisher: business.name,
  category: "fitness",
  // Que Google pueda mostrar imágenes grandes (Discover) y fragmentos completos. Sin index/follow: son lo
  // predeterminado, y así no chocan con el noindex que Next.js pone en la página 404.
  robots: { "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  formatDetection: { telephone: false, address: false, email: false },
};

export const rootViewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
};

export function RootShell({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  const { t } = content(lang);
  return (
    <html lang={locales[lang].html} className={fonts}>
      {/* eslint-disable-next-line @next/next/no-head-element -- es el <html> de los layouts raíz de app/, no una página */}
      <head>
        <script dangerouslySetInnerHTML={{ __html: scrollTopScript }} />
      </head>
      <body data-public-site>
        <SiteSession>
          <JsonLd data={siteGraph(lang)} />
          <IconSprite />
          <a className="skip-link" href="#main">
            {t.general.irAlContenido}
          </a>
          <MotionProvider labels={t.video}>
            {children}
          </MotionProvider>
          <Analytics />
          <PublicChat />
        </SiteSession>
      </body>
    </html>
  );
}
