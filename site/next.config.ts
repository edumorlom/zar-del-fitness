import { withPostHogConfig } from "@posthog/nextjs-config";
import { PHOTO_MAX_MB } from "./portal/lib/photo-file";
import { DIGUI_ORIGIN } from "./portal/lib/digui-config";
import path from "node:path";
import type { NextConfig } from "next";
import { deviceSizes, imageSizes } from "./lib/image-variants.mjs";

const root = path.join(__dirname, "..");

const nextConfig: NextConfig = {
  // El servidor con sólo lo que usa (server.js y sus node_modules), en .next/standalone/, para deploy/Dockerfile.
  output: "standalone",
  // Una pestaña abierta durante un despliegue debe renovar sus chunks al navegar.
  deploymentId: process.env.GITHUB_SHA,
  // Las URLs del sitio terminan en "/" (/blog/), como las tenía WordPress: así las conoce Google.
  trailingSlash: true,
  // …pero la redirección a la URL con "/" la hace proxy.ts, sólo en el sitio: las del portal (/clientes, /ingresar y
  // los pasos de Clerk) no la llevan.
  skipTrailingSlashRedirect: true,
  // Las copias en WebP de cada ancho las hace scripts/copy-images.mjs en el build, y lib/image-loader.ts las pone en
  // el srcset: sin el optimizador de imágenes de Next.js.
  images: { loader: "custom", loaderFile: "./lib/image-loader.ts", deviceSizes, imageSizes },
  // Los precios, planes, horarios y textos están en db/, en la raíz del repo: sin esto, Turbopack no lee archivos fuera
  // de site/.
  turbopack: { root },
  outputFileTracingRoot: root,
  // Las rutas dinámicas también leen estos archivos desde el servidor standalone, fuera de site/.
  outputFileTracingIncludes: {
    "/*": ["../db/blog/**/*.md", "../db/legal/**/*.md"],
    "**/opengraph-image*": ["lib/og/*.ttf", "../db/img/logo.webp", "../db/img/ronald-hero.jpg", "../db/img/podcasts/*.webp"],
  },
  outputFileTracingExcludes: { "*": ["site/public/**"] },
  poweredByHeader: false,
  // Tres layouts raíz (app/(es), app/(en) y app/(portal)): la 404 va aparte, en app/global-not-found.tsx.
  // experimental.inlineCss no conviene: Next.js pone el CSS dos veces en el HTML (en <style> y en los datos de React),
  // la página pesa el doble comprimida y Lighthouse dio peor primera pintada (1,7 s contra 1,5 s) el 2026-10-12.
  experimental: {
    globalNotFound: true,
    // El multipart incluye los demás campos de la ficha además de la foto.
    serverActions: { bodySizeLimit: `${PHOTO_MAX_MB + 1}mb` },
  },
  // Los mismos encabezados de seguridad que tenía el .htaccess. HSTS sin includeSubDomains. Permissions-Policy no toca
  // fullscreen ni autoplay: los necesitan los videos de YouTube. El micrófono, para el chat de digui.ai (sus llamadas):
  // sin self no alcanza, porque el navegador sólo se lo pasa al iframe si la página también lo tiene.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: `camera=(), microphone=(self "${DIGUI_ORIGIN}"), geolocation=(), payment=(), usb=()` },
        ],
      },
      // Las fotos (public/img/) cambian poco: una semana, como en cPanel. Los .js y .css ya llevan un año (con hash).
      { source: "/img/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800" }] },
    ];
  },
};

const posthogApiKey = process.env.POSTHOG_API_KEY;
const posthogProjectId = process.env.POSTHOG_PROJECT_ID;

export default posthogApiKey && posthogProjectId
  ? withPostHogConfig(nextConfig, {
      personalApiKey: posthogApiKey,
      projectId: posthogProjectId,
      host: process.env.POSTHOG_API_HOST || "https://us.posthog.com",
      sourcemaps: { enabled: true, deleteAfterUpload: true, failOnError: true },
    })
  : nextConfig;
