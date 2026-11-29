export function Kpi({
  label,
  sub,
  value,
  unit,
  of,
  money,
  foot,
  wide,
  children,
}: {
  label: string;
  sub: string;
  value: number | string;
  unit?: string;
  of?: string;
  money?: boolean;
  foot?: React.ReactNode;
  wide?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <section className={wide ? "card kpi kpi--wide" : "card kpi"}>
      <p className="label">{label}</p>
      <p className="kpi__sub">{sub}</p>
      <p className={money ? "kpi__big kpi__big--money" : "kpi__big"}>
        {value}
        {unit && <small>{unit}</small>}
        {of && <span className="muted kpi__of">{of}</span>}
      </p>
      {children}
      {typeof foot === "string" ? <p className="kpi__foot">{foot}</p> : foot}
    </section>
  );
}

export function Notice({
  title,
  text,
  aside,
  role,
}: {
  title: React.ReactNode;
  text?: React.ReactNode;
  aside?: React.ReactNode;
  role?: string;
}) {
  const body = (
    <>
      <p className="strong">{title}</p>
      {text && <p className="muted">{text}</p>}
    </>
  );
  return (
    <div className={aside ? "card notice notice--row" : "card notice"} role={role}>
      {aside ? (
        <>
          <div>{body}</div>
          {aside}
        </>
      ) : (
        body
      )}
    </div>
  );
}

export function Empty({ title, text }: { title: string; text?: React.ReactNode }) {
  return (
    <div className="card empty">
      <p className="fact">{title}</p>
      {text && <p className="muted">{text}</p>}
    </div>
  );
}
