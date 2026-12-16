import Link from "next/link";
import { PortalPhoto } from "./PortalPhoto";

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

export function Avatar({ name, photo, quiet }: { name: string | null; photo: string | null; quiet?: boolean }) {
  if (photo) return <PortalPhoto size="avatar" className="person__img" src={photo} alt="" width={36} height={36} />;
  return (
    <span className={quiet ? "avatar avatar--sm avatar--quiet" : "avatar avatar--sm"} aria-hidden="true">
      {name ? initials(name) : "—"}
    </span>
  );
}

export function Person({
  name,
  label,
  photo,
  sub,
  href,
  quiet,
  children,
}: {
  name: string | null;
  label?: string;
  photo: string | null;
  sub?: React.ReactNode;
  href?: string;
  quiet?: boolean;
  children?: React.ReactNode;
}) {
  const inner = (
    <>
      <Avatar name={name} photo={photo} quiet={quiet} />
      <span>
        <span className={quiet ? undefined : "strong"}>{name ?? label}</span>
        {children}
        {sub && <span className="person__sub">{sub}</span>}
      </span>
    </>
  );
  return href ? (
    <Link className="person" href={href}>
      {inner}
    </Link>
  ) : (
    <span className="person">{inner}</span>
  );
}
