// Lo común de los formularios del portal (las Server Actions de portal/*-actions.ts): lo que responden y cómo leen
// sus campos. Sin base ni servidor: también lo usan las páginas y los tests.

/** Un correo que mandó una acción: a quién, y si Resend lo aceptó. */
export type Mail = { to: string; sent: boolean };

/**
 * Lo que responde un formulario. `mail`: el correo que mandó; el formulario lo muestra en un cartel (components/Form.tsx).
 * `next`: adónde va la página al cerrar ese cartel. `redirectTo`: adónde va apenas se guarda.
 */
export type FormState = { error?: string; ok?: string; mail?: Mail; next?: string; redirectTo?: string } | null;

/** Un campo de texto, sin espacios de más ("" si no vino). */
export const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

/** Un número escrito con coma o con punto ("80,9" → 80.9); NaN si no es un número. */
export const decimal = (form: FormData, key: string) => Number(text(form, key).replace(",", "."));

/** Un correo con la forma de un correo: alcanza para saber si se le puede escribir. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const isEmail = (v: string | null | undefined): v is string => EMAIL.test(v ?? "");
