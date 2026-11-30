import { Icon } from "./Icon";
import { Lines } from "./Lines";
import { OpeningTimeline } from "./OpeningTimeline";
import { content } from "@/lib/content";
import { fill, type Lang } from "@/lib/i18n";
import styles from "./Visit.module.css";

export function Visit({ lang }: { lang: Lang }) {
  const { t, contact, links, schedule } = content(lang);
  const v = t.visita;
  return (
    <section className={`section ${styles.visit}`} id="gym">
      <div className={`container ${styles.grid}`}>
        <div>
          <p className="eyebrow" data-reveal>
            {v.antetitulo}
          </p>
          <h2 className="h2 h2--sm" data-lines>
            <Lines lines={[`${schedule.daysLabel},`, `*${v.acento}*`]} />
          </h2>

          <OpeningTimeline days={schedule.days} range={schedule.range}
            slots={schedule.slots.map(({ from, to, opens, lastEntry, label }) => ({ from, to, opens, lastEntry, label }))}
            text={{
              open: v.abierto,
              opensToday: v.abreHoy,
              closed: fill(v.cerrado, { dias: schedule.daysText, hora: schedule.slots[0].opens }),
              now: v.ahora,
              schedule: `${schedule.daysLabel} · ${schedule.slotsText}`,
              timeline: fill(v.franjas, { franjas: schedule.slots.map((s) => fill(v.franja, { desde: s.opens, hasta: s.closes })).join(` ${t.horario.y} `) }),
            }}
          />

          <ul className={styles.list} data-reveal-stagger>
            <li>
              <Icon name="clock" />
              <div>
                <strong>{fill(v.clases, { duracion: schedule.classLength })}</strong>
                <span>{fill(v.ultimoIngreso, { horas: schedule.lastEntries })}</span>
              </div>
            </li>
            <li>
              <Icon name="pin" />
              <div>
                <strong>{contact.gym}</strong>
                <span>
                  {contact.address}. {v.cerca}
                </span>
              </div>
            </li>
          </ul>

          <div className={styles.ctas} data-reveal>
            <a className="btn btn--gold" href={links.waPresencial} data-magnetic>
              <Icon name="wa" />
              <span>{v.boton}</span>
            </a>
            <a className="link-arrow" href={links.directions}>
              {v.comoLlegar} <Icon name="arrow-ur" />
            </a>
          </div>
        </div>

        <div className={styles.map} data-reveal-img>
          <iframe
            title={fill(v.mapa, { lugar: `${contact.gym}, ${contact.address}` })}
            src={links.mapEmbed}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            tabIndex={-1}
          />
          <div className={styles.pin} aria-hidden="true">
            <Icon name="pin" className="" />
          </div>
          {/* Tapa el mapa: así no se arrastra (el pin dorado es fijo y marcaría otra calle) y tocarlo abre la ficha
              de Google Maps. Va al lado del iframe y no envolviéndolo: un iframe no puede ir dentro de un link. */}
          <a
            className={styles.mapLink}
            href={links.googleMaps}
            aria-label={fill(v.abrirMapa, { lugar: contact.gym })}
            data-cursor={t.general.cursorMapa}
          />
        </div>
      </div>
    </section>
  );
}
