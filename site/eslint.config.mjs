import { defineConfig } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Entre páginas se navega con <a> común (carga completa): así Lenis, GSAP y las secciones fijadas
      // arrancan de cero en cada página, y los links "/#seccion" llegan bien al inicio.
      "@next/next/no-html-link-for-pages": "off",
    },
  },
]);

export default eslintConfig;
