"use client";

import "./globals.css";
import { useEffect } from "react";
import posthog from "posthog-js";
import { fonts } from "@/lib/fonts";
import styles from "@/components/NotFoundPage.module.css";

export default function GlobalError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => { posthog.captureException(error); }, [error]);

  return (
    <html lang="es" className={fonts}>
      <body>
        <title>Zar del Fitness · Página no disponible</title>
        <main className={styles.wrap}>
          <div className="container">
            <h1 className="h2">No pudimos cargar <em className="serif gold-text">la página.</em></h1>
            <p className={styles.lead} lang="en">This page couldn’t load. Try again or return to the home page.</p>
            <div className={styles.links}>
              <button className="btn btn--gold" onClick={retry}>Reintentar <span lang="en">/ Retry</span></button>
              <a className="link-arrow" href="/">Inicio</a>
              <a className="link-arrow" href="/en/" lang="en">Home in English</a>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
