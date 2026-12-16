import "server-only";

// Resend admite dos pedidos por segundo en el plan del gimnasio.
export const RESEND_GAP_MS = 600;
let nextSend = 0;

export async function sendMail(mail: { to: string; subject: string; html: string; attachments: { filename: string; path: string; content_id: string }[] }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.warn(`Falta RESEND_API_KEY: no se mandó "${mail.subject}".`);
    return false;
  }
  // Reservar el siguiente envío antes de ceder el control incluye tandas y correos individuales concurrentes.
  const sendAt = Math.max(Date.now(), nextSend);
  nextSend = sendAt + RESEND_GAP_MS;
  const delay = sendAt - Date.now();
  if (delay > 0) await new Promise<void>((resolve) => setTimeout(resolve, delay));
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(15000),
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: "Zar del Fitness <no-reply@zardelfitness.com.ar>", ...mail, to: [mail.to] }),
    });
    if (res.ok) return true;
    console.error(`Resend no mandó "${mail.subject}": ${res.status} ${await res.text()}`);
  } catch (e) {
    console.error(`Resend no mandó "${mail.subject}":`, e);
  }
  return false;
}
