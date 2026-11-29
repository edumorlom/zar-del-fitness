"use client";

import { useEffect, useState } from "react";
import { fill, WEEKDAYS_ES } from "@/lib/i18n";
import { GYM_TIME_ZONE } from "@/lib/gym-time";
import styles from "./Visit.module.css";

type StatusProps = {
  /** Los días que abre, como Date.getDay(): 0 es domingo. */
  days: number[];
  /** Horas en decimal: 14.5 = 14:30. */
  slots: { from: number; to: number; opens: string; lastEntry: string; label: string }[];
  range: { from: number; to: number };
  text: {
    open: string;
    opensToday: string;
    closed: string;
    now: string;
    timeline: string;
    /** Lo que se ve antes de saber la hora (en el HTML del build). */
    schedule: string;
  };
};

type Now = { day: number; hour: number };

function nowInGym(): Now {
  const parts = new Intl.DateTimeFormat("es-AR", {
    timeZone: GYM_TIME_ZONE,
    weekday: "long",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "0";
  return { day: WEEKDAYS_ES.indexOf(get("weekday")), hour: Number(get("hour")) + Number(get("minute")) / 60 };
}

function describe({ day, hour }: Now, { days, slots, text }: StatusProps) {
  const workday = days.includes(day);
  const slot = workday ? slots.find((s) => hour >= s.from && hour < s.to) : undefined;
  if (slot) return { open: true, text: fill(text.open, { hora: slot.lastEntry }) };
  const next = workday ? slots.find((s) => hour < s.from) : undefined;
  if (next) return { open: false, text: fill(text.opensToday, { hora: next.opens }) };
  return { open: false, text: text.closed };
}

function useNow() {
  const [now, setNow] = useState<Now | null>(null);
  useEffect(() => {
    const update = () => setNow(nowInGym());
    update();
    const id = setInterval(update, 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export function OpeningTimeline(props: StatusProps) {
  const { days, range, slots, text } = props;
  const now = useNow();
  const info = now ? describe(now, props) : null;
  const { from, to } = range;
  const pct = (hour: number) => `${((hour - from) / (to - from)) * 100}%`;
  const ticks = Array.from({ length: Math.ceil((to - from) / 2) }, (_, i) => from + i * 2);
  const showMarker = now && days.includes(now.day) && now.hour >= from && now.hour <= to;

  return (
    <>
      <div data-reveal>
        <p className={styles.status} data-open={info?.open ?? false} aria-live="polite">
          <span className={styles.statusDot} />
          {info?.text ?? text.schedule}
        </p>
      </div>
      <div className={styles.timeline} data-reveal>
        <div className={styles.bar} role="img" aria-label={text.timeline}
          style={{ backgroundSize: `${100 / (to - from)}% 100%` }}>
          {slots.map((slot, i) => (
            <span key={slot.label} className={styles.slot}
              style={{ left: pct(slot.from), width: `calc(${pct(slot.to)} - ${pct(slot.from)})`, animationDelay: `${0.3 + i * 0.2}s` }}>
              <em>{slot.label}</em>
            </span>
          ))}
          {showMarker && (
            <span className={styles.now} style={{ left: pct(now.hour) }} aria-hidden="true"><b>{text.now}</b></span>
          )}
        </div>
        <div className={styles.ticks} aria-hidden="true">
          {ticks.map((tick) => <span key={tick} style={{ left: pct(tick) }}>{tick}</span>)}
        </div>
      </div>
    </>
  );
}
