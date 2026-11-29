import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { cancelAppointment, requestAppointment } from "~/agenda-actions";
import { Form } from "~/components/Form";
import { Title } from "~/components/Title";
import { Shell } from "~/components/Shell";
import { homeOf, isTeam } from "~/lib/access";
import { requireViewer } from "~/lib/auth";
import { requireConsent } from "~/lib/consent";
import { openAppointments } from "~/lib/appointment-data";
import { dateOf, longDate, timeOf } from "~/lib/format";
import { MAX_DAILY_APPOINTMENTS } from "~/lib/slots";
import { availableSlots, bookableDaysFrom } from "~/lib/turnos";
import { getLang } from "~/lib/lang";
import { locales, pick } from "@/lib/i18n";

export const generateMetadata = async (): Promise<Metadata> => ({ title: pick(await getLang())("Pedir turno", "Request a check-in") });

export default async function BookingPage({ searchParams }: { searchParams: Promise<{ dia?: string }> }) {
  const viewer = await requireViewer();
  if (!viewer.scopes.includes("user")) redirect(isTeam(viewer) ? "/portal/agenda" : homeOf(viewer));
  await requireConsent(viewer);
  const sp = await searchParams;
  const [open] = await openAppointments(viewer.id);
  const lang = await getLang();
  const tr = pick(lang);
  const DAY = new Intl.DateTimeFormat(locales[lang].intl, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  const inline = (d: string) => (lang === "en" ? longDate(d, lang) : longDate(d).toLowerCase());

  if (open)
    return (
      <Shell viewer={viewer}>
        <section className="narrow">
          <p className="eyebrow">
            <span className="dot" /> {tr("Tu turno", "Your booking")}
          </p>
          <Title
            as="h1"
            plain={open.status === "confirmed" ? tr("Tu control", "Your check-in is") : tr("Tu pedido", "Your booking")}
            accent={open.status === "confirmed" ? tr("confirmado", "confirmed") : tr("de turno", "request")}
            className="h2"
          />
          <div className="card turn" data-reveal>
            <span className={open.status === "confirmed" ? "chip chip--gold" : "chip chip--due"}>
              {open.status === "confirmed"
                ? open.requested_at
                  ? tr("Reprogramado", "Rescheduled")
                  : tr("Confirmado", "Confirmed")
                : tr("Esperando confirmación", "Awaiting confirmation")}
            </span>
            <p className="fact">{longDate(dateOf(open.starts_at), lang)}</p>
            <p className="turn__time">{timeOf(open.starts_at)} h</p>
            {open.requested_at && (
              <p className="muted">
                {tr(
                  `El Zar lo movió: habías pedido el ${inline(dateOf(open.requested_at))} a las ${timeOf(open.requested_at)}.`,
                  `The Zar moved it: you had asked for ${inline(dateOf(open.requested_at))} at ${timeOf(open.requested_at)}.`
                )}
              </p>
            )}
            {open.status === "requested" && (
              <p className="muted">
                {tr(
                  "Al confirmarse, recibís la invitación de Google Calendar por correo.",
                  "Once confirmed, you’ll get a Google Calendar invite by email."
                )}
              </p>
            )}
            <Form
              action={cancelAppointment}
              submit={tr("Cancelar turno", "Cancel booking")}
              button="btn btn--ghost btn--sm"
              event="booking_cancelled"
              confirm={{
                title: tr("¿Cancelar", "Cancel"),
                accent: tr("el turno?", "this booking?"),
                text: tr(`El ${inline(dateOf(open.starts_at))} a las ${timeOf(open.starts_at)} h. Podés pedir otro después.`, `${inline(dateOf(open.starts_at))} at ${timeOf(open.starts_at)}. You can request another later.`),
                yes: tr("Cancelar turno", "Cancel booking"),
                no: tr("Volver", "Back"),
              }}
            >
              <input type="hidden" name="id" value={open.id} />
            </Form>
          </div>
          <Link className="back" href="/portal/mi-progreso">
            ← {tr("Mi progreso", "My progress")}
          </Link>
        </section>
      </Shell>
    );

  const days = bookableDaysFrom();
  const day = days.includes(sp.dia ?? "") ? sp.dia! : days[0];
  const slots = day ? await availableSlots(day) : [];
  const groups = [
    { label: tr("Mañana", "Morning"), list: slots.filter((s) => Number(timeOf(s.start).slice(0, 2)) < 13) },
    { label: tr("Tarde", "Afternoon"), list: slots.filter((s) => Number(timeOf(s.start).slice(0, 2)) >= 13) },
  ].filter((g) => g.list.length);

  return (
    <Shell viewer={viewer}>
      <section>
        <div className="block__head">
          <div>
            <p className="eyebrow">
              <span className="dot" /> {tr("Tu próximo control", "Your next check-in")}
            </p>
            <Title as="h1" plain={tr("Pedí tu", "Request a")} accent={tr("turno", "check-in")} className="h2" />
            <p className="sub">
              {tr(
                `Elegí un horario del viernes. Hay hasta ${MAX_DAILY_APPOINTMENTS} turnos por día. El Zar confirma tu solicitud y recibís la invitación por correo.`,
                `Pick a Friday time. Up to ${MAX_DAILY_APPOINTMENTS} check-ins per day. Once the Zar confirms, you’ll get an email invite.`
              )}
            </p>
          </div>
        </div>

        <nav className="days" aria-label={tr("Día", "Day")}>
          {days.map((d) => (
            <Link key={d} className="days__chip" href={`/portal/turno?dia=${d}`} aria-current={d === day ? "date" : undefined}>
              {DAY.format(new Date(`${d}T12:00:00Z`)).replace(/\./g, "")}
            </Link>
          ))}
        </nav>

        <div className="card form" data-reveal>
          <h2 className="card-title">{day ? longDate(day, lang) : tr("Sin días disponibles", "No available days")}</h2>
          {groups.length === 0 ? (
            <p className="muted">
              {day
                ? tr("Sin horarios para este viernes. Probá con otro.", "No times left. Choose another Friday.")
                : tr("Volvé a consultar más adelante.", "Check back later.")}
            </p>
          ) : (
            groups.map((g) => (
              <div key={g.label} className="slots">
                <p className="label">{g.label}</p>
                <div className="slots__grid">
                  {g.list.map((s) => (
                    <Form
                      key={s.start.toISOString()}
                      action={requestAppointment}
                      submit={`${timeOf(s.start)} h`}
                      button="slot"
                      event="booking_requested"
                      className="inline-form"
                      confirm={{
                        title: tr("¿Pedir", "Request"),
                        accent: tr("este turno?", "this time?"),
                        text: tr(`El ${inline(day)} a las ${timeOf(s.start)} h.`, `${inline(day)} at ${timeOf(s.start)}.`),
                        yes: tr("Pedir turno", "Request booking"),
                        no: tr("Volver", "Back"),
                      }}
                    >
                      <input type="hidden" name="start" value={s.start.toISOString()} />
                    </Form>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </Shell>
  );
}
