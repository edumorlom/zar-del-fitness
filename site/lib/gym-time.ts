import horarios from "../../db/horarios.json" with { type: "json" };

export const GYM_TIME_ZONE = horarios.zonaHoraria;

const offset = new Intl.DateTimeFormat("en", { timeZone: GYM_TIME_ZONE, timeZoneName: "longOffset" });
const year = new Intl.DateTimeFormat("en", { timeZone: GYM_TIME_ZONE, year: "numeric" });

export function gymOffset(date: string) {
  const gmt = offset.formatToParts(new Date(`${date}T12:00:00Z`)).find((part) => part.type === "timeZoneName")!.value;
  return gmt.slice(3) || "+00:00";
}

export const gymYear = () => year.format(new Date());
